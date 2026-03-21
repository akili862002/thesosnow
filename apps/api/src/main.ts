import { appRouter, webhookRouter } from "@repo/api/root";
import { createContext } from "@repo/api/context";
import { env } from "@repo/api/env";
import { createBunServeHandler } from "trpc-bun-adapter";
import { socketHandler } from "@repo/api/ws-server";

const bunHandler = createBunServeHandler(
  {
    router: appRouter,
    createContext: createContext as any,
    onError: (error: any) => {
      // TODO: Add logger here
    },
    endpoint: "/api",
    batching: {
      enabled: true,
    },
    responseMeta(opts: any) {
      if (opts.ctx) {
        // console.log(`REQUEST: `, opts.ctx.req.url);
      }
      return {
        status: 200,
        headers: {
          "Access-Control-Allow-Origin": "*",
          "Access-Control-Allow-Methods": "*",
          "Access-Control-Allow-Headers": "*",
          "Content-Type": "application/json",
        },
      };
    },
  },
  {
    port: env.PORT,
    async fetch(request, server) {
      // Handle WebSocket upgrade requests
      const url = new URL(request.url);
      if (url.pathname.startsWith("/socket.io/")) {
        return socketHandler.fetch(request, server as any);
      }

      if (url.pathname.startsWith("/webhook/elevenlabs")) {
        return await webhookRouter.elevenLabsWebhook(request);
      }

      return new Response("It's working");
    },
  },
);

const server = Bun.serve({
  ...bunHandler,
  websocket: socketHandler.websocket,
});

console.log(
  `Server listening on port: ${server.port} - http://localhost:${server.port}`,
);
console.log(
  `WebSocket server available at: ws://localhost:${server.port}/socket.io/`,
);
