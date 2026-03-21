import { db } from "@repo/db";
import { VictimService } from "./modules/victim/victim.service";
import { LocationService } from "./modules/location/location.service";
import { MarkerService } from "./modules/marker/marker.service";
import { wsServer } from "./ws/ws-server";
import { ConversationService } from "./modules/conversation/conversation.service";
import { elevenLabsClient } from "./libs/elevenlabs";
import { VehicleService } from "./modules/vehicle/vehicle.service";
import { RescuerService } from "./modules/rescuer/rescuer.service";
import { RescuePlanService } from "./modules/rescue-plan/rescue-plan.service";
import { WebhookService } from "./modules/webhook/webhook.service";
import { mapClient } from "./libs/map";

const victimService = new VictimService(db, wsServer, mapClient);
const locationService = new LocationService(db, wsServer, mapClient);
const markerService = new MarkerService(db, wsServer);
const vehicleService = new VehicleService(db, wsServer);
const rescuerService = new RescuerService(db, wsServer);
const rescuePlanService = new RescuePlanService(db, wsServer);
const conversationService = new ConversationService(elevenLabsClient);
const webhookService = new WebhookService(
  db,
  elevenLabsClient,
  mapClient,
  wsServer,
);

const services = {
  victim: victimService,
  location: locationService,
  marker: markerService,
  vehicle: vehicleService,
  rescuer: rescuerService,
  rescuePlan: rescuePlanService,
  conversation: conversationService,
  webhook: webhookService,
};

export default services;
