import { z } from "zod";

const envSchema = z.object({
  VITE_API_URL: z.string(),
  VITE_SOCKET_URL: z.string(),
  VITE_AGENT_ID: z.string(),
  VITE_CLOUDINARY_CLOUD_NAME: z.string(),
  VITE_CLOUDINARY_UPLOAD_PRESET: z.string(),
});

export const env = envSchema.parse(import.meta.env);
