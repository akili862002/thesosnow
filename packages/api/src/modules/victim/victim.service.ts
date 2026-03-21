import { Database, tables } from "@repo/db";
import {
  CreateVictimInputDto,
  FindManyVictimsWhereInputDto,
  UpdateVictimInputDto,
} from "./victim.dto";
import { and, eq, ilike, or, SQL, desc } from "drizzle-orm";
import type { WsServer } from "../../ws/ws-server";
import { MapClient } from "../../libs/map";

export class VictimService {
  constructor(
    private readonly db: Database,
    private readonly wsServer: WsServer,
    private readonly mapClient: MapClient,
  ) {}

  async findMany(input: FindManyVictimsWhereInputDto) {
    const whereClause: SQL[] = [];

    if (input.search) {
      whereClause.push(
        or(
          ilike(tables.victim.fullname, `%${input.search}%`),
          ilike(tables.victim.phone, `%${input.search}%`),
        )!,
      );
    }

    return this.db.query.victim.findMany({
      where: whereClause.length > 0 ? and(...whereClause) : undefined,
      orderBy: [desc(tables.victim.createdAt)],
      with: {
        tags: true,
        location: true,
      },
    });
  }

  async findById(id: string) {
    return this.db.query.victim.findFirst({
      where: eq(tables.victim.id, id),
    });
  }

  async create(input: CreateVictimInputDto) {
    const result = await this.db
      .insert(tables.victim)
      .values(input)
      .returning();
    this.wsServer.emitVictimModified();
    return result;
  }

  async update(input: UpdateVictimInputDto) {
    const result = await this.db
      .update(tables.victim)
      .set(input.data)
      .where(eq(tables.victim.id, input.id))
      .returning({
        id: tables.victim.id,
      });
    this.wsServer.emitVictimModified();
    return result;
  }

  async delete(id: string) {
    const result = await this.db
      .delete(tables.victim)
      .where(eq(tables.victim.id, id))
      .returning({
        id: tables.victim.id,
      });
    this.wsServer.emitVictimModified();
    return result;
  }
}
