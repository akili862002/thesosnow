import { z } from "zod";
import { tables } from "@repo/db";

export const findManyLocationSortEnum = z.enum([
  "newest",
  "oldest",
  "a-z",
  "z-a",
  "priority-asc",
  "priority-desc",
]);

export type FindManyLocationSortEnum = z.infer<typeof findManyLocationSortEnum>;

export const findLocationsWhereInputDto = z.object({
  search: z.string().optional(),
  sort: findManyLocationSortEnum.optional(),
  type: z.enum(["victim", "helper"]).optional(),
  victimId: z.string().optional(),
});

export type FindManyLocationsWhereInputDto = z.infer<
  typeof findLocationsWhereInputDto
>;

export const findByIdLocationInputDto = z.object({
  id: z.string(),
});

export type FindByIdLocationInputDto = z.infer<typeof findByIdLocationInputDto>;

export const createLocationInputDto = z.object({
  note: z.string().optional(),
  emergencyLevel: z.enum(tables.emergencyLevelEnum.enumValues).optional(),
  lat: z.number(),
  lng: z.number(),
  address: z.string().optional(),
  formattedAddress: z.string().optional(),
  victims: z
    .array(
      z.object({
        fullname: z.string(),
        phone: z.string().optional(),
        phone2: z.string().optional(),
        email: z.string().optional(),
        age: z.number().optional(),
        gender: z.enum(tables.genderEnum.enumValues).optional(),
      }),
    )
    .min(1),
});

export type CreateLocationInputDto = z.infer<typeof createLocationInputDto>;

export const updateLocationInputDto = z.object({
  id: z.string(),
  data: createLocationInputDto.partial(),
});

export type UpdateLocationInputDto = z.infer<typeof updateLocationInputDto>;

export const deleteLocationInputDto = z.object({
  id: z.string(),
});

export type DeleteLocationInputDto = z.infer<typeof deleteLocationInputDto>;
