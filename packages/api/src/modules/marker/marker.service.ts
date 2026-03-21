import { Database, tables } from "@repo/db";
import {
  CreateMarkerInputDto,
  FindManyMarkersWhereInputDto,
  UpdateMarkerInputDto,
} from "./marker.dto";
import { and, eq, ilike, SQL, desc } from "drizzle-orm";
import type { WsServer } from "../../ws/ws-server";

export class MarkerService {
  constructor(
    private readonly db: Database,
    private readonly wsServer: WsServer,
  ) {}

  async findMany(input: FindManyMarkersWhereInputDto) {
    const whereClause: SQL[] = [];

    if (input.search) {
      whereClause.push(ilike(tables.marker.note, `%${input.search}%`));
    }

    if (input.type) {
      whereClause.push(eq(tables.marker.type, input.type));
    }

    return this.db.query.marker.findMany({
      where: whereClause.length > 0 ? and(...whereClause) : undefined,
      orderBy: [desc(tables.marker.createdAt)],
    });
  }

  async findById(id: string) {
    return this.db.query.marker.findFirst({
      where: eq(tables.marker.id, id),
    });
  }

  async create(input: CreateMarkerInputDto) {
    const [result] = await this.db
      .insert(tables.marker)
      .values(input)
      .returning();
    this.wsServer.emitMarkerModified();
    return result;
  }

  async update(input: UpdateMarkerInputDto) {
    const result = await this.db
      .update(tables.marker)
      .set(input.data)
      .where(eq(tables.marker.id, input.id))
      .returning({
        id: tables.marker.id,
      });
    this.wsServer.emitMarkerModified();
    return result;
  }

  async delete(id: string) {
    const result = await this.db
      .delete(tables.marker)
      .where(eq(tables.marker.id, id))
      .returning({
        id: tables.marker.id,
      });
    this.wsServer.emitMarkerModified();
    return result;
  }
}
