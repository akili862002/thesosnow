import { appRouter, webhookRouter } from "@repo/api/root";
import { createContext } from "@repo/api/context";
import { env } from "@repo/api/env";
import { createBunHttpHandler } from "trpc-bun-adapter";
import { socketHandler } from "@repo/api/ws-server";

const CORS_HEADERS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "*",
  "Access-Control-Allow-Headers": "*",
};

const bunHandler = createBunHttpHandler({
  router: appRouter,
  createContext: createContext as any,
  endpoint: "/api",
  batching: {
    enabled: true,
  },
  responseMeta(opts: any) {
    return {
      status: 202,
      headers: {
        ...CORS_HEADERS,
      },
    };
  },
  emitWsUpgrades: false,
});

const server = Bun.serve({
  // ...bunHandler,
  port: env.PORT,
  async fetch(request, server) {
    if (request.method === "OPTIONS") {
      return new Response(null, {
        status: 204,
        headers: CORS_HEADERS,
      });
    }

    const url = new URL(request.url);

    if (url.pathname.startsWith("/socket.io/")) {
      return socketHandler.fetch(request, server);
    }

    let trpcRequest = request;

    // Some clients send POST/PUT/PATCH without content-type; tRPC rejects those.
    if (
      url.pathname.startsWith("/api") &&
      ["POST", "PUT", "PATCH"].includes(request.method) &&
      !request.headers.get("content-type")
    ) {
      const headers = new Headers(request.headers);
      headers.set("content-type", "application/json");
      trpcRequest = new Request(request, { headers });
    }

    if (url.pathname.startsWith("/webhook/elevenlabs")) {
      return await webhookRouter.elevenLabsWebhook(request);
    }

    return (
      bunHandler(trpcRequest, server) ??
      new Response("Not found", { status: 404 })
    );
  },
  websocket: socketHandler.websocket,
});

console.log(
  `Server listening on port: ${server.port} - http://localhost:${server.port}`,
);
console.log(
  `WebSocket server available at: ws://localhost:${server.port}/socket.io/`,
);
