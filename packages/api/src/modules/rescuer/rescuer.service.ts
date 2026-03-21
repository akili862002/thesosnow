import { Database, tables } from "@repo/db";
import {
  CreateRescuerInputDto,
  FindRescuersWhereInputDto,
  UpdateRescuerInputDto,
} from "./rescuer.dto";
import { and, eq, ilike, or, SQL, desc } from "drizzle-orm";
import type { WsServer } from "../../ws/ws-server";

export class RescuerService {
  constructor(
    private readonly db: Database,
    private readonly wsServer: WsServer,
  ) {}

  async findMany(input: FindRescuersWhereInputDto) {
    const whereClause: SQL[] = [];

    if (input.search) {
      whereClause.push(
        or(
          ilike(tables.rescuer.fullName, `%${input.search}%`),
          ilike(tables.rescuer.phone, `%${input.search}%`),
        )!,
      );
    }

    if (input.status) {
      whereClause.push(eq(tables.rescuer.status, input.status));
    }

    return this.db.query.rescuer.findMany({
      where: whereClause.length > 0 ? and(...whereClause) : undefined,
      orderBy: [desc(tables.rescuer.createdAt)],
    });
  }

  async findById(id: string) {
    return this.db.query.rescuer.findFirst({
      where: eq(tables.rescuer.id, id),
    });
  }

  async create(input: CreateRescuerInputDto) {
    const [result] = await this.db
      .insert(tables.rescuer)
      .values(input)
      .returning();
    this.wsServer.emitRescuerModified();
    return result;
  }

  async update(input: UpdateRescuerInputDto) {
    const result = await this.db
      .update(tables.rescuer)
      .set(input.data)
      .where(eq(tables.rescuer.id, input.id))
      .returning({ id: tables.rescuer.id });
    this.wsServer.emitRescuerModified();
    return result;
  }

  async delete(id: string) {
    const result = await this.db
      .delete(tables.rescuer)
      .where(eq(tables.rescuer.id, id))
      .returning({ id: tables.rescuer.id });
    this.wsServer.emitRescuerModified();
    return result;
  }
}
