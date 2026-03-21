import { z } from "zod";

export const envSchema = z.object({
  NODE_ENV: z
    .enum(["test", "development", "production", "staging"])
    .default("development"),
  PORT: z.string().default("8000"),
  DATABASE_URL: z.string(),
  ADMIN_HOST_URL: z.string(),
  ELEVENLABS_API_KEY: z.string(),
  ELEVENLABS_WEBHOOK_SECRET: z.string(),
  GOONG_MAP_API_KEY: z.string(),
  OPENAI_API_KEY: z.string(),
});

export const env = envSchema.parse(process.env);
export const isDev = env.NODE_ENV === "development";
