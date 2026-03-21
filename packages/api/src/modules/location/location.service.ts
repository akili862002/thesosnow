import { Database, tables } from "@repo/db";
import {
  CreateLocationInputDto,
  FindManyLocationSortEnum,
  FindManyLocationsWhereInputDto,
  UpdateLocationInputDto,
} from "./location.dto";
import { and, eq, ilike, SQL, desc, asc, or, exists } from "drizzle-orm";
import type { WsServer } from "../../ws/ws-server";

export class LocationService {
  constructor(
    private readonly db: Database,
    private readonly wsServer: WsServer,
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

    return this.db.query.location.findMany({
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
  }

  async findById(id: string) {
    return this.db.query.location.findFirst({
      where: eq(tables.location.id, id),
      with: {
        victims: true,
      },
    });
  }

  async create(input: CreateLocationInputDto) {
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

      const [createdVictim] = await tx
        .insert(tables.victim)
        .values({
          ...input.victim,
          locationId: createdLocation.id,
        })
        .returning();

      return {
        victim: createdVictim,
        location: createdLocation,
      };
    });

    this.wsServer.emitLocationModified();
    return result;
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
