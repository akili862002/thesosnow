import { Database, tables } from "@repo/db";
import { eq, inArray, desc } from "drizzle-orm";
import type {
  CreateRescuePlanInputDto,
  FindRescuePlansInputDto,
  GenerateDescriptionInputDto,
  UpdateRescuePlanInputDto,
} from "./rescue-plan.dto";
import { openai } from "../../libs/openai";

export class RescuePlanService {
  constructor(private readonly db: Database) {}

  async findMany(input: FindRescuePlansInputDto) {
    const plans = await this.db.query.rescuePlan.findMany({
      where: input.status
        ? eq(tables.rescuePlan.status, input.status)
        : undefined,
      orderBy: [desc(tables.rescuePlan.createdAt)],
      with: {
        victims: { with: { victim: true } },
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
        victims: { with: { victim: true } },
        rescuers: { with: { rescuer: true } },
        vehicles: { with: { vehicle: true } },
      },
    });
  }

  async create(input: CreateRescuePlanInputDto) {
    const { victimIds, rescuerIds, vehicleIds, ...planData } = input;

    const [plan] = await this.db
      .insert(tables.rescuePlan)
      .values(planData)
      .returning();

    if (victimIds?.length) {
      await this.db.insert(tables.rescuePlanVictim).values(
        victimIds.map(victimId => ({ planId: plan.id, victimId })),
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

    return this.findById(plan.id);
  }

  async update(input: UpdateRescuePlanInputDto) {
    const { victimIds, rescuerIds, vehicleIds, ...planData } = input.data;

    if (Object.keys(planData).length > 0) {
      await this.db
        .update(tables.rescuePlan)
        .set(planData)
        .where(eq(tables.rescuePlan.id, input.id));
    }

    if (victimIds !== undefined) {
      await this.db
        .delete(tables.rescuePlanVictim)
        .where(eq(tables.rescuePlanVictim.planId, input.id));
      if (victimIds.length) {
        await this.db.insert(tables.rescuePlanVictim).values(
          victimIds.map(victimId => ({ planId: input.id, victimId })),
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

    return this.findById(input.id);
  }

  async delete(id: string) {
    const [result] = await this.db
      .delete(tables.rescuePlan)
      .where(eq(tables.rescuePlan.id, id))
      .returning({ id: tables.rescuePlan.id });
    return result;
  }

  // ── AI: suggest victim groupings ────────────────────────────
  async suggestVictimGroups() {
    const victims = await this.db.query.victim.findMany({
      with: { location: true },
    });

    if (!victims.length) return { groups: [] };

    const victimSummaries = victims
      .map(v =>
        [
          `ID: ${v.id}`,
          `Name: ${v.fullname}`,
          `Address: ${v.addressText ?? "unknown"}`,
          `Emergency: ${v.location?.emergencyLevel ?? "unknown"}`,
          `Note: ${v.note ?? "none"}`,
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
          content: `Given these victims, suggest optimal groupings for rescue teams. Group by proximity (same area/address), emergency severity, and situation type. Each group should be manageable by one rescue team (2–5 victims max).

Victims:
${victimSummaries}

Respond with JSON: { "groups": [{ "name": string, "victimIds": string[], "reasoning": string }] }`,
        },
      ],
    });

    const content = response.choices[0]?.message?.content ?? "{}";
    const parsed = JSON.parse(content) as {
      groups: { name: string; victimIds: string[]; reasoning: string }[];
    };
    return parsed;
  }

  // ── AI: generate plan description from selected victims ──────
  async generateDescription(input: GenerateDescriptionInputDto) {
    const victims = await this.db.query.victim.findMany({
      where: inArray(tables.victim.id, input.victimIds),
      with: { location: true, tags: true },
    });

    const summaries = victims
      .map(v =>
        [
          `Name: ${v.fullname}`,
          `Phone: ${v.phone ?? "N/A"}`,
          `Address: ${v.addressText ?? "unknown"}`,
          `Emergency level: ${v.location?.emergencyLevel ?? "unknown"}`,
          `Condition notes: ${v.note ?? "none"}`,
          `Tags: ${v.tags?.map(t => t.name).join(", ") || "none"}`,
        ].join("; "),
      )
      .join("\n");

    const response = await openai.chat.completions.create({
      model: "gpt-4o-mini",
      messages: [
        {
          role: "system",
          content:
            "You are an experienced disaster response coordinator writing operational rescue plans.",
        },
        {
          role: "user",
          content: `Write a concise rescue plan description for the team assigned to the following victims. Include: situation summary, key actions, medical supplies and equipment to bring, safety precautions, and expected challenges. Keep it practical and under 200 words.

Victims:
${summaries}`,
        },
      ],
    });

    return {
      description: response.choices[0]?.message?.content ?? "",
    };
  }
}
