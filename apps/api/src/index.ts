import Fastify from "fastify";
import cors from "@fastify/cors";
import websocket from "@fastify/websocket";
import { config } from "./config.js";
import { getDatabase, closeDatabase } from "./db/index.js";
import { sessionRoutes, actionRoutes, statusRoutes } from "./routes/index.js";
import { handleMessage, handleClose } from "./websocket/index.js";

const fastify = Fastify({
  logger: true,
  bodyLimit: config.maxPayloadSize,
});

async function start() {
  try {
    getDatabase();

    await fastify.register(cors, {
      origin: true,
      credentials: true,
    });

    await fastify.register(websocket, {
      options: {
        maxPayload: config.maxPayloadSize,
      },
    });

    await fastify.register(sessionRoutes, { prefix: "/api" });
    await fastify.register(actionRoutes, { prefix: "/api" });
    await fastify.register(statusRoutes, { prefix: "/api" });

    fastify.register(async function (instance) {
      instance.get("/ws", { websocket: true }, (socket, _request) => {
        socket.on("message", (message) => {
          handleMessage(socket, message.toString());
        });

        socket.on("close", () => {
          handleClose(socket);
        });

        socket.on("error", (error) => {
          console.error("WebSocket error:", error);
          handleClose(socket);
        });
      });
    });

    await fastify.listen({ port: config.port, host: config.host });
    console.log(`Server running at http://${config.host}:${config.port}`);
    console.log(`WebSocket available at ws://${config.host}:${config.port}/ws`);
    console.log(`Use local Whisper: ${config.useLocalWhisper}`);
    console.log(`Local Whisper model: ${config.localWhisperModel}`);
    console.log(`Python path: ${config.pythonPath}`);
  } catch (err) {
    fastify.log.error(err);
    process.exit(1);
  }
}

process.on("SIGINT", () => {
  closeDatabase();
  process.exit(0);
});

process.on("SIGTERM", () => {
  closeDatabase();
  process.exit(0);
});

start();
