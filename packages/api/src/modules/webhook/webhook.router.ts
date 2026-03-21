import services from "../../services";
import { ElevenLabsWebhookBody } from "./webhook.type";

export const webhookRouter = {
  elevenLabsWebhook: async (req: Request) => {
    const body: ElevenLabsWebhookBody = await req.json();
    const conversationId = body.data.conversation_id;

    await services.webhook.handleElevenLabsWebhook(conversationId);
    return new Response("OK");
  },
};
