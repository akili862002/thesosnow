import { Database, tables, type EmergencyLevelEnum } from "@repo/db";
import { ElevenLabsClient } from "../../libs/elevenlabs";
import { eq } from "drizzle-orm";
import type { MapClient } from "../../libs/map";
import { WsServer } from "../../ws/ws-server";
import { openai } from "../../libs/openai";

type EmergencyLevel = "Cực kỳ nguy cấp" | "Cao" | "Trung bình";

export class WebhookService {
  constructor(
    private readonly db: Database,
    private readonly elevenLabsClient: ElevenLabsClient,
    private readonly mapClient: MapClient,
    private readonly wsServer: WsServer,
  ) {}

  async handleElevenLabsWebhook(conversationId: string) {
    const conversation =
      await this.elevenLabsClient.conversationalAi.conversations.get(
        conversationId,
      );

    console.log(`[Webhook]: Processing conversation ${conversationId}`);

    const phoneNumber =
      conversation.conversationInitiationClientData?.dynamicVariables
        ?.phone_number;
    const collectionResults = conversation.analysis?.dataCollectionResults;

    const victimName = collectionResults?.["name"].value as string | undefined;
    const fullAddress = collectionResults?.["full_address"]?.value;
    const gender = collectionResults?.["gender"].value as
      | "male"
      | "female"
      | undefined;
    const needsMedical = collectionResults?.["needs_medical"].value as
      | "YES"
      | "NO"
      | undefined;
    const emergencyLevel = collectionResults?.["emergency_level"].value as
      | EmergencyLevel
      | undefined;

    if (!phoneNumber) {
      return null;
    }

    const summaryResponse = await openai.chat.completions.create({
      model: "gpt-5.2",
      messages: [
        {
          role: "user",
          content: `Bạn là chuyên gia điều phối cứu trợ khẩn cấp. Dưới đây là bản ghi một cuộc gọi cứu hộ tới tổng đài. Hãy viết một câu tóm tắt ngắn gọn (1 câu, tối đa 15 từ) về tình trạng khẩn cấp hoặc nhu cầu trợ giúp, chỉ tập trung vào mức độ nguy cấp hoặc loại sự cố cần xử lý.

Yêu cầu bắt buộc:
- KHÔNG đề cập địa chỉ hoặc bất kỳ thông tin cá nhân nào.
- KHÔNG thêm phần mở đầu, kết luận, gạch đầu dòng hoặc ký tự thừa.
- Chỉ trả lời đúng nội dung câu tóm tắt.
- Tập trung làm rõ những nguy hiểm, thương tích, số lượng người gặp nạn, nguyên nhân gây nguy hiểm (nếu có thể).

Dữ liệu:
${JSON.stringify({ conversation: conversation.transcript })}

Ví dụ đầu ra:
Nhà ngập nước, 4 người mắc kẹt cần cứu hộ gấp
Hai người bị thương do sập mái nhà xưởng
Có nạn nhân nguy kịch do tai nạn giao thông
`,
        },
      ],
    });
    const summary = summaryResponse.choices[0].message.content;

    const victim = await this.db.query.victim.findFirst({
      where: eq(tables.victim.phone, phoneNumber as string),
    });

    if (victim) {
      await this.db
        .update(tables.victim)
        .set({
          conversations: [...(victim.conversations || []), conversationId],
        })
        .where(eq(tables.victim.id, victim.id));
      this.wsServer.emitVictimModified();
      this.wsServer.emitLocationModified();

      return new Response("OK");
    }

    const [createdVictim] = await this.db
      .insert(tables.victim)
      .values({
        fullname: victimName as string,
        phone: phoneNumber as string,
        gender: gender || undefined,
        addressText: fullAddress as string,
        conversations: [conversationId],
      })
      .returning();
    this.wsServer.emitVictimModified();

    const geocode = await this.mapClient.geocode(fullAddress as string);
    if (geocode) {
      const formattedAddress = geocode.results[0].formatted_address;
      console.log(`[Webhook]: Geocoded address: ${formattedAddress}`);
      console.log({
        lat: geocode.results[0].geometry.location.lat,
        lng: geocode.results[0].geometry.location.lng,
      });

      const [createdLocation] = await this.db
        .insert(tables.location)
        .values({
          summary,
          lat: geocode.results[0].geometry.location.lat,
          lng: geocode.results[0].geometry.location.lng,
          address: formattedAddress,
          note: needsMedical ? "Có người bị thương" : "",
          emergencyLevel: this.mappingEmergencyLevel(emergencyLevel),
        })
        .returning();

      await this.db
        .update(tables.victim)
        .set({ locationId: createdLocation.id })
        .where(eq(tables.victim.id, createdVictim.id));

      console.log(createdLocation);
      this.wsServer.emitLocationModified();
    }

    return new Response("OK");
  }

  private mappingEmergencyLevel(
    emergencyLevel: EmergencyLevel | undefined,
  ): EmergencyLevelEnum {
    switch (emergencyLevel) {
      case "Cực kỳ nguy cấp":
        return "critical";
      case "Cao":
        return "high";
      case "Trung bình":
        return "medium";
      default:
        return "medium";
    }
  }
}
