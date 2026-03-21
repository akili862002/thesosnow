import type { ElevenLabsClient } from "../../libs/elevenlabs";

export class ConversationService {
  constructor(private readonly elevenLabsClient: ElevenLabsClient) {}

  async findMany() {
    const conversations =
      await this.elevenLabsClient.conversationalAi.conversations.list();
    return conversations.conversations;
  }

  async findById(id: string) {
    const conversation =
      await this.elevenLabsClient.conversationalAi.conversations.get(id);
    return conversation;
  }

  async audioByConversationId(conversationId: string) {
    const audio =
      await this.elevenLabsClient.conversationalAi.conversations.audio.get(
        conversationId,
      );
    return audio;
  }
}
