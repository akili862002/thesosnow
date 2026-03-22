import { Database, tables } from "@repo/db";
import { eq, inArray, desc, and } from "drizzle-orm";
import { TRPCError } from "@trpc/server";
import type {
  CreateRescuePlanInputDto,
  FindRescuePlansInputDto,
  GenerateDescriptionInputDto,
  UpdateRescuePlanInputDto,
} from "./rescue-plan.dto";
import { openai } from "../../libs/openai";
import type { WsServer } from "../../ws/ws-server";

export class RescuePlanService {
  constructor(
    private readonly db: Database,
    private readonly wsServer: WsServer,
  ) { }

  async findMany(input: FindRescuePlansInputDto) {
    const plans = await this.db.query.rescuePlan.findMany({
      where: input.status
        ? eq(tables.rescuePlan.status, input.status)
        : undefined,
      orderBy: [desc(tables.rescuePlan.createdAt)],
      with: {
        locations: { with: { location: true } },
        rescuers: { with: { rescuer: true } },
        vehicles: { with: { vehicle: true } },
      },
    });
    return plans;
  }

  async findById(id: string) {
    return this.db.query.rescuePlan.findFirst({
      where: eq(tables.rescuePlan.id, id),
      with: {
        locations: { with: { location: true } },
        rescuers: { with: { rescuer: true } },
        vehicles: { with: { vehicle: true } },
      },
    });
  }

  private async generateTitle(locationIds?: string[]): Promise<string> {
    if (!locationIds?.length) return "Giải cứu khẩn cấp";

    const locs = await this.db.query.location.findMany({
      where: inArray(tables.location.id, locationIds),
      columns: { id: true, address: true },
    });

    const first = locs[0]?.address ?? "địa điểm không rõ";
    if (locs.length === 1) return `Giải cứu tại ${first}`;
    return `Giải cứu tại ${first} và ${locs.length - 1} địa điểm khác`;
  }

  async create(input: CreateRescuePlanInputDto) {
    const { locationIds, rescuerIds, vehicleIds, ...planData } = input;

    const title = planData.title || await this.generateTitle(locationIds);

    const [plan] = await this.db
      .insert(tables.rescuePlan)
      .values({ ...planData, title })
      .returning();

    if (locationIds?.length) {
      await this.db.insert(tables.rescuePlanLocation).values(
        locationIds.map(locationId => ({ planId: plan.id, locationId })),
      );
    }

    if (rescuerIds?.length) {
      await this.db.insert(tables.rescuePlanRescuer).values(
        rescuerIds.map(rescuerId => ({ planId: plan.id, rescuerId })),
      );
    }

    if (vehicleIds?.length) {
      await this.db.insert(tables.rescuePlanVehicle).values(
        vehicleIds.map(vehicleId => ({ planId: plan.id, vehicleId })),
      );
    }

    await this.syncRescuerStatuses(rescuerIds ?? []);
    return this.findById(plan.id);
  }

  async update(input: UpdateRescuePlanInputDto) {
    const { locationIds, rescuerIds, vehicleIds, ...planData } = input.data;

    // Non-draft plans: only allow status changes
    const existing = await this.db.query.rescuePlan.findFirst({
      where: eq(tables.rescuePlan.id, input.id),
      columns: { status: true, createdAt: true },
    });
    if (existing && existing.status !== "draft") {
      const isStatusOnlyChange =
        Object.keys(planData).length === 1 && "status" in planData &&
        locationIds === undefined && rescuerIds === undefined && vehicleIds === undefined;
      if (!isStatusOnlyChange) {
        throw new TRPCError({
          code: "FORBIDDEN",
          message: "Chỉ có thể thay đổi trạng thái của kế hoạch đang hoạt động.",
        });
      }
    }

    // Collect current rescuers before any changes (needed for sync when only status changes)
    const currentRescuerRows = await this.db.query.rescuePlanRescuer.findMany({
      where: eq(tables.rescuePlanRescuer.planId, input.id),
    });
    const currentRescuerIds = currentRescuerRows.map(r => r.rescuerId);

    if (Object.keys(planData).length > 0) {
      await this.db
        .update(tables.rescuePlan)
        .set(planData)
        .where(eq(tables.rescuePlan.id, input.id));
    }

    if (locationIds !== undefined) {
      await this.db
        .delete(tables.rescuePlanLocation)
        .where(eq(tables.rescuePlanLocation.planId, input.id));
      if (locationIds.length) {
        await this.db.insert(tables.rescuePlanLocation).values(
          locationIds.map(locationId => ({ planId: input.id, locationId })),
        );
      }
    }

    if (rescuerIds !== undefined) {
      await this.db
        .delete(tables.rescuePlanRescuer)
        .where(eq(tables.rescuePlanRescuer.planId, input.id));
      if (rescuerIds.length) {
        await this.db.insert(tables.rescuePlanRescuer).values(
          rescuerIds.map(rescuerId => ({ planId: input.id, rescuerId })),
        );
      }
    }

    if (vehicleIds !== undefined) {
      await this.db
        .delete(tables.rescuePlanVehicle)
        .where(eq(tables.rescuePlanVehicle.planId, input.id));
      if (vehicleIds.length) {
        await this.db.insert(tables.rescuePlanVehicle).values(
          vehicleIds.map(vehicleId => ({ planId: input.id, vehicleId })),
        );
      }
    }

    // Sync status for all affected rescuers (old + new to handle additions and removals)
    const allAffected = [...new Set([...currentRescuerIds, ...(rescuerIds ?? [])])];
    await this.syncRescuerStatuses(allAffected);

    // When a plan is completed, resolve all associated locations
    if (planData.status === "completed") {
      await this.resolveLocations(input.id);
    }

    return this.findById(input.id);
  }

  async delete(id: string) {
    const plan = await this.db.query.rescuePlan.findFirst({
      where: eq(tables.rescuePlan.id, id),
      columns: { status: true, createdAt: true },
    });
    if (plan && plan.status !== "draft") {
      throw new TRPCError({
        code: "FORBIDDEN",
        message: "Chỉ có thể xóa kế hoạch ở trạng thái nháp.",
      });
    }

    // Collect rescuers before cascade deletes the junction rows
    const existing = await this.db.query.rescuePlanRescuer.findMany({
      where: eq(tables.rescuePlanRescuer.planId, id),
    });
    const rescuerIds = existing.map(r => r.rescuerId);

    const [result] = await this.db
      .delete(tables.rescuePlan)
      .where(eq(tables.rescuePlan.id, id))
      .returning({ id: tables.rescuePlan.id });

    await this.syncRescuerStatuses(rescuerIds);
    return result;
  }

  // ── Sync rescuer.status based on active plan assignments ─────
  private async syncRescuerStatuses(rescuerIds: string[]) {
    if (!rescuerIds.length) return;

    // Find all rescuers currently in any active plan
    const activePlans = await this.db.query.rescuePlan.findMany({
      where: eq(tables.rescuePlan.status, "active"),
      with: { rescuers: true },
    });
    const onMissionIds = new Set(
      activePlans.flatMap(p => p.rescuers.map(r => r.rescuerId)),
    );

    for (const id of rescuerIds) {
      if (onMissionIds.has(id)) {
        await this.db
          .update(tables.rescuer)
          .set({ status: "on_mission" })
          .where(eq(tables.rescuer.id, id));
      } else {
        // Only reset to available if currently on_mission — don't override off_duty/injured
        await this.db
          .update(tables.rescuer)
          .set({ status: "available" })
          .where(
            and(
              eq(tables.rescuer.id, id),
              eq(tables.rescuer.status, "on_mission"),
            ),
          );
      }
    }

    this.wsServer.emitRescuerModified();
  }

  // ── Resolve all locations of a completed plan ─────────────────
  private async resolveLocations(planId: string) {
    const locationRows = await this.db.query.rescuePlanLocation.findMany({
      where: eq(tables.rescuePlanLocation.planId, planId),
    });
    const locationIds = locationRows.map(r => r.locationId);
    if (!locationIds.length) return;

    await this.db
      .update(tables.location)
      .set({ status: "safe", isResolved: true })
      .where(inArray(tables.location.id, locationIds));

    this.wsServer.emitLocationModified();
  }

  // ── AI: suggest location groupings ──────────────────────────
  async suggestVictimGroups() {
    const locations = await this.db.query.location.findMany();

    if (!locations.length) return { groups: [] };

    const locationSummaries = locations
      .map(l =>
        [
          `ID: ${l.id}`,
          `Address: ${l.address ?? "unknown"}`,
          `Emergency: ${l.emergencyLevel ?? "unknown"}`,
          `Summary: ${l.summary ?? "none"}`,
          `Note: ${l.note ?? "none"}`,
        ].join(", "),
      )
      .join("\n");

    const response = await openai.chat.completions.create({
      model: "gpt-4o-mini",
      response_format: { type: "json_object" },
      messages: [
        {
          role: "system",
          content:
            "You are a disaster response coordinator. Respond only with valid JSON.",
        },
        {
          role: "user",
          content: `Given these rescue locations, suggest optimal groupings for rescue teams. Group by proximity, emergency severity, and situation type. Each group should be manageable by one rescue team (2–5 locations max).

Locations:
${locationSummaries}

Respond with JSON: { "groups": [{ "name": string, "locationIds": string[], "reasoning": string }] }`,
        },
      ],
    });

    const content = response.choices[0]?.message?.content ?? "{}";
    const parsed = JSON.parse(content) as {
      groups: { name: string; locationIds: string[]; reasoning: string }[];
    };
    return parsed;
  }

  // ── AI: generate plan description from selected locations ────
  async generateDescription(input: GenerateDescriptionInputDto) {
    const locations = await this.db.query.location.findMany({
      where: inArray(tables.location.id, input.locationIds),
    });

    const summaries = locations
      .map(l =>
        [
          `Address: ${l.address ?? "unknown"}`,
          `Emergency level: ${l.emergencyLevel ?? "unknown"}`,
          `Summary: ${l.summary ?? "none"}`,
          `Notes: ${l.note ?? "none"}`,
          `Tags: ${l.tags?.join(", ") || "none"}`,
        ].join("; "),
      )
      .join("\n");

    const response = await openai.chat.completions.create({
      model: "gpt-4o-mini",
      messages: [
        {
          role: "system",
          content: `Bạn là điều phối viên cứu hộ thảm họa. Nhiệm vụ: viết kế hoạch tác chiến ngắn gọn, súc tích, thực tế cho đội cứu hộ. Luôn trả lời bằng tiếng Việt. Không giải thích thêm ngoài kế hoạch.`,
        },
        {
          role: "user",
          content: `Viết kế hoạch cứu hộ cho đội được phân công đến các địa điểm sau:

${summaries}

Cấu trúc bắt buộc (dưới 200 từ, mỗi mục 1–2 câu):
- **Tình huống:** [Tóm tắt hiện trạng]
- **Hành động:** [Các bước ưu tiên]
- **Trang bị:** [Thiết bị + vật tư y tế cần mang]
- **An toàn:** [Biện pháp bảo hộ]
- **Thách thức:** [Rủi ro dự kiến]`,
        },
      ],
      temperature: 0.3,
    });

    return {
      description: response.choices[0]?.message?.content ?? "",
    };
  }
}
