import { ElevenLabsClient } from "@elevenlabs/elevenlabs-js";
import { env } from "../env";

export const elevenLabsClient = new ElevenLabsClient({
  apiKey: env.ELEVENLABS_API_KEY,
});
export type { ElevenLabsClient };
