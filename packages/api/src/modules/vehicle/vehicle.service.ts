import { Database, tables } from "@repo/db";
import {
  CreateVehicleInputDto,
  FindVehiclesWhereInputDto,
  UpdateVehicleInputDto,
} from "./vehicle.dto";
import { and, eq, ilike, SQL, desc } from "drizzle-orm";
import type { WsServer } from "../../ws/ws-server";

export class VehicleService {
  constructor(
    private readonly db: Database,
    private readonly wsServer: WsServer,
  ) {}

  async findMany(input: FindVehiclesWhereInputDto) {
    const whereClause: SQL[] = [];

    if (input.search) {
      whereClause.push(ilike(tables.vehicle.name, `%${input.search}%`));
    }

    return this.db.query.vehicle.findMany({
      where: whereClause.length > 0 ? and(...whereClause) : undefined,
      orderBy: [desc(tables.vehicle.createdAt)],
    });
  }

  async findById(id: string) {
    return this.db.query.vehicle.findFirst({
      where: eq(tables.vehicle.id, id),
    });
  }

  async create(input: CreateVehicleInputDto) {
    const [result] = await this.db
      .insert(tables.vehicle)
      .values(input)
      .returning();
    this.wsServer.emitVehicleModified();
    return result;
  }

  async update(input: UpdateVehicleInputDto) {
    const result = await this.db
      .update(tables.vehicle)
      .set(input.data)
      .where(eq(tables.vehicle.id, input.id))
      .returning({
        id: tables.vehicle.id,
      });
    this.wsServer.emitVehicleModified();
    return result;
  }

  async delete(id: string) {
    const result = await this.db
      .delete(tables.vehicle)
      .where(eq(tables.vehicle.id, id))
      .returning({
        id: tables.vehicle.id,
      });
    this.wsServer.emitVehicleModified();
    return result;
  }
}
