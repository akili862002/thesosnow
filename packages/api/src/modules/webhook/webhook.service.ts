import { Database, tables, type EmergencyLevelEnum } from "@repo/db";
import { ElevenLabsClient } from "../../libs/elevenlabs";
import { eq } from "drizzle-orm";
import type { MapClient } from "../../libs/map";
import { WsServer } from "../../ws/ws-server";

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

    const victim = await this.db.query.victim.findFirst({
      where: eq(tables.victim.phone, phoneNumber as string),
    });

    if (victim) {
      // TODO: Update status of victim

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
