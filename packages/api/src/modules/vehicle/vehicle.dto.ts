import { z } from "zod";

export const findVehiclesWhereInputDto = z.object({
  search: z.string().optional(),
});

export type FindVehiclesWhereInputDto = z.infer<
  typeof findVehiclesWhereInputDto
>;

export const findByIdVehicleInputDto = z.object({
  id: z.string(),
});

export type FindByIdVehicleInputDto = z.infer<typeof findByIdVehicleInputDto>;

export const createVehicleInputDto = z.object({
  image: z.string().optional(),
  name: z.string().optional(),
  note: z.string().optional(),
  tags: z.string().optional(),
});

export type CreateVehicleInputDto = z.infer<typeof createVehicleInputDto>;

export const updateVehicleInputDto = z.object({
  id: z.string(),
  data: createVehicleInputDto.partial(),
});

export type UpdateVehicleInputDto = z.infer<typeof updateVehicleInputDto>;
