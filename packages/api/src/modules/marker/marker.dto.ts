import { tables } from "@repo/db";
import { z } from "zod";

export const findMarkersWhereInputDto = z.object({
  search: z.string().optional(),
  type: z.enum(["mark", "area"]).optional(),
});

export type FindManyMarkersWhereInputDto = z.infer<
  typeof findMarkersWhereInputDto
>;

export const findByIdMarkerInputDto = z.object({
  id: z.string(),
});

export type FindByIdMarkerInputDto = z.infer<typeof findByIdMarkerInputDto>;

export const createMarkerInputDto = z.object({
  type: z.enum(tables.markerTypeEnum.enumValues),
  lat: z.number(),
  lng: z.number(),
  note: z.string().optional(),
  name: z.string().optional(),
  color: z.string().optional(),
  fillOpacity: z.number().optional(),
  isClosedPath: z.boolean().optional(),
  paths: z.array(z.tuple([z.number(), z.number()])).optional(),
  markType: z.string().optional(),
});

export type CreateMarkerInputDto = z.infer<typeof createMarkerInputDto>;

export const updateMarkerInputDto = z.object({
  id: z.string(),
  data: createMarkerInputDto.partial(),
});

export type UpdateMarkerInputDto = z.infer<typeof updateMarkerInputDto>;

export const deleteMarkerInputDto = z.object({
  id: z.string(),
});

export type DeleteMarkerInputDto = z.infer<typeof deleteMarkerInputDto>;
