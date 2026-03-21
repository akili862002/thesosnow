import { z } from "zod";

export const findRescuersWhereInputDto = z.object({
  search: z.string().optional(),
  status: z
    .enum(["available", "on_mission", "off_duty", "injured"])
    .optional(),
});

export type FindRescuersWhereInputDto = z.infer<
  typeof findRescuersWhereInputDto
>;

export const findByIdRescuerInputDto = z.object({
  id: z.string(),
});

export type FindByIdRescuerInputDto = z.infer<typeof findByIdRescuerInputDto>;

export const createRescuerInputDto = z.object({
  fullName: z.string().min(1),
  phone: z.string().min(1),
  secondaryPhone: z.string().optional(),
  email: z.string().optional(),
  address: z.string().optional(),
  role: z
    .enum([
      "medic",
      "diver",
      "firefighter",
      "mountain_rescue",
      "logistics",
      "coordinator",
    ])
    .optional(),
  status: z
    .enum(["available", "on_mission", "off_duty", "injured"])
    .optional(),
  experienceLevel: z
    .enum(["junior", "intermediate", "senior", "lead"])
    .optional(),
  certifications: z.array(z.string()).optional(),
  region: z.string().optional(),
  avatarUrl: z.string().optional(),
  note: z.string().optional(),
});

export type CreateRescuerInputDto = z.infer<typeof createRescuerInputDto>;

export const updateRescuerInputDto = z.object({
  id: z.string(),
  data: createRescuerInputDto.partial(),
});

export type UpdateRescuerInputDto = z.infer<typeof updateRescuerInputDto>;
