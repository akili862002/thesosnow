import { Server as Engine } from "@socket.io/bun-engine";
import { Server } from "socket.io";
import type { ClientToServerEvents, ServerToClientEvents } from "./ws.share";
import { db, type Database } from "@repo/db";

class WsServer {
  public io: Server<ClientToServerEvents, ServerToClientEvents>;
  public engine: Engine;

  constructor(private readonly db: Database) {
    this.io = new Server({
      cors: {
        origin: "*",
        methods: ["GET", "POST"],
        credentials: true,
      },
    });

    this.engine = new Engine({
      path: "/socket.io/",
    });

    this.io.bind(this.engine);

    console.log("Socket server initialized");

    // Middleware
    this.io.use((socket, next) => {
      return next();
    });

    this.io.on("connection", socket => {
      socket.on("disconnect", reason => {
        console.log(`Client disconnected: ${socket.id}, reason: ${reason}`);
      });
    });

    this.io.on("error", error => {
      console.error(`Socket error: ${error}`);
    });
  }

  public emitLocationModified() {
    console.log("Emitting location modified");
    this.io.emit("location:modified");
  }

  public emitVictimModified() {
    this.io.emit("victim:modified");
  }
  public emitMarkerModified() {
    this.io.emit("marker:modified");
  }

  public emitVehicleModified() {
    this.io.emit("vehicle:modified");
  }

  public emitRescuerModified() {
    this.io.emit("rescuer:modified");
  }

  public getHandler() {
    return this.engine.handler();
  }
}

export const wsServer = new WsServer(db);
export type { WsServer };

export const socketHandler = wsServer.getHandler();
export const io = wsServer.io;
