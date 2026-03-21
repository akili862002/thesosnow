import { z } from "zod";

export const findVictimsWhereInputDto = z.object({
  search: z.string().optional(),
});

export type FindManyVictimsWhereInputDto = z.infer<
  typeof findVictimsWhereInputDto
>;

export const findByIdVictimInputDto = z.object({
  id: z.string(),
});

export type FindByIdVictimInputDto = z.infer<typeof findByIdVictimInputDto>;

export const createVictimInputDto = z.object({
  fullname: z.string(),
  phone: z.string(),
  phone2: z.string().optional(),
  email: z.string().optional(),
  age: z.number().optional(),
  gender: z.enum(["male", "female", "other"]).optional(),
  note: z.string().optional(),
  facebookURL: z.string().optional(),
  addressText: z.string().optional(),
  tags: z.array(z.uuid()).optional(),
});

export type CreateVictimInputDto = z.infer<typeof createVictimInputDto>;

export const updateVictimInputDto = z.object({
  id: z.string(),
  data: createVictimInputDto.partial(),
});

export type UpdateVictimInputDto = z.infer<typeof updateVictimInputDto>;

export const deleteVictimInputDto = z.object({
  id: z.string(),
});

export type DeleteVictimInputDto = z.infer<typeof deleteVictimInputDto>;
