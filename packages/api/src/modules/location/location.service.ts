import { Database, tables } from "@repo/db";
import {
  CreateLocationInputDto,
  FindManyLocationSortEnum,
  FindManyLocationsWhereInputDto,
  UpdateLocationInputDto,
} from "./location.dto";
import { and, eq, ilike, SQL, desc, asc, or, exists } from "drizzle-orm";
import type { WsServer } from "../../ws/ws-server";
import { MapClient } from "../../libs/map";
import { openai } from "../../libs/openai";
import { Victim } from "../../../../db/schemas/victim.schema";
import { Location } from "../../../../db/schemas/location.schema";

export class LocationService {
  constructor(
    private readonly db: Database,
    private readonly wsServer: WsServer,
    private readonly mapClient: MapClient,
  ) {}

  async findMany(input: FindManyLocationsWhereInputDto) {
    const whereClause: SQL[] = [];

    if (input.search && input.search.trim() !== "") {
      const searchTerm = `%${input.search.trim()}%`;
      whereClause.push(
        or(
          ilike(tables.location.address, searchTerm),
          exists(
            this.db
              .select({ id: tables.victim.id })
              .from(tables.victim)
              .where(
                and(
                  eq(tables.victim.locationId, tables.location.id),
                  or(
                    ilike(tables.victim.fullname, searchTerm),
                    ilike(tables.victim.phone, searchTerm),
                  ),
                ),
              ),
          ),
        )!,
      );
    }

    let orderBy: SQL | undefined;
    const sortMapping: Record<FindManyLocationSortEnum, SQL> = {
      newest: desc(tables.location.createdAt),
      oldest: asc(tables.location.createdAt),
      "a-z": asc(tables.location.address),
      "z-a": desc(tables.location.address),
      "priority-asc": desc(tables.location.emergencyLevel),
      "priority-desc": asc(tables.location.emergencyLevel),
    };
    if (input.sort) {
      orderBy = sortMapping[input.sort];
    }

    const locations = await this.db.query.location.findMany({
      where: whereClause.length > 0 ? and(...whereClause) : undefined,
      orderBy: orderBy ? [orderBy] : undefined,
      with: {
        victims: {
          with: {
            tags: true,
          },
        },
      },
    });

    return locations.map(location => {
      let title = "Cần cứu hộ";
      if (location.emergencyLevel === "critical") {
        title = "Cực kỳ nguy cấp";
      } else if (location.emergencyLevel === "high") {
        title = "Rất nguy cấp";
      } else if (location.emergencyLevel === "medium") {
        title = "Cần hỗ trợ";
      }

      return {
        title,
        ...location,
        victims: location.victims.map(victim => ({
          ...victim,
          tags: victim.tags.map(tag => tag.name),
        })),
      };
    });
  }

  async findById(id: string) {
    const location = await this.db.query.location.findFirst({
      where: eq(tables.location.id, id),
      with: {
        victims: {
          with: {
            tags: true,
          },
        },
        label: true,
      },
    });
    if (!location) return null;

    return {
      ...location,
      victims: location.victims.map(victim => ({
        ...victim,
        tags: victim.tags.map(tag => tag.name),
      })),
    };
  }

  async create(input: CreateLocationInputDto) {
    const geocode = await this.mapClient.reverseGeocode(input.lat, input.lng);
    if (geocode) {
      input.lat = geocode.results[0].geometry.location.lat;
      input.lng = geocode.results[0].geometry.location.lng;
      input.address = geocode.results[0].formatted_address;
    }
    const result = await this.db.transaction(async tx => {
      const [createdLocation] = await tx
        .insert(tables.location)
        .values({
          lat: input.lat,
          lng: input.lng,
          address: input.address,
          note: input.note,
          emergencyLevel: input.emergencyLevel,
        })
        .returning();

      const createdVictims = await tx
        .insert(tables.victim)
        .values(
          input.victims.map(v => ({
            ...v,
            locationId: createdLocation.id,
          })),
        )
        .returning();

      return {
        victims: createdVictims,
        location: createdLocation,
      };
    });

    this.wsServer.emitLocationModified();
    this.generateSummary(result.location, result.victims);

    return result;
  }

  async generateSummary(location: Location, victims: Victim[]) {
    const summary = await openai.chat.completions.create({
      model: "gpt-4o",
      messages: [
        {
          role: "user",
          content: `Dưới đây là thông tin một ca cứu hộ. Hãy viết một câu tóm tắt ngắn gọn (1 câu, tối đa 15 từ) về tình trạng khẩn cấp từ dữ liệu sau (KHÔNG nêu địa chỉ, không nêu chi tiết cá nhân), chỉ nhấn mạnh mức độ khẩn cấp hoặc loại sự cố cần cứu trợ. Lưu ý: Chỉ trả về đúng nội dung câu tóm tắt, không thêm bất kỳ phần mở đầu hay kết luận nào.
Dữ liệu:
${JSON.stringify({ location, victims })}
Ví dụ đầu ra: 
- "Có 1 người bị tai nạn và cần cứu hộ"
- "Có người đang bị thương nặng cần cứu giúp"
- "Trường hợp cấp cứu y tế tại hiện trường"
`,
        },
      ],
    });
    await this.db
      .update(tables.location)
      .set({ summary: summary.choices[0].message.content })
      .where(eq(tables.location.id, location.id));

    this.wsServer.emitLocationModified();
  }

  async update(input: UpdateLocationInputDto) {
    const result = await this.db
      .update(tables.location)
      .set(input.data)
      .where(eq(tables.location.id, input.id))
      .returning({
        id: tables.location.id,
      });
    this.wsServer.emitLocationModified();
    return result;
  }

  async delete(id: string) {
    const result = await this.db
      .delete(tables.location)
      .where(eq(tables.location.id, id))
      .returning({
        id: tables.location.id,
      });
    this.wsServer.emitLocationModified();
    return result;
  }
}
