import type { FastifyInstance } from "fastify";
import { isApiKeyConfigured, config } from "../config.js";
import { isWhisperAvailable, isUsingLocalWhisper, checkLocalWhisperAvailable } from "../services/index.js";

export async function statusRoutes(fastify: FastifyInstance) {
  fastify.get("/status", async (_request, reply) => {
    const localWhisperAvailable = await checkLocalWhisperAvailable();

    return reply.send({
      apiOnline: true,
      whisperAvailable: isWhisperAvailable(),
      voskAvailable: false,
      simulationMode: config.simulationMode,
      openaiConfigured: isApiKeyConfigured(),
      localWhisperEnabled: isUsingLocalWhisper(),
      localWhisperAvailable,
      localWhisperModel: config.localWhisperModel,
    });
  });

  fastify.get("/health", async (_request, reply) => {
    return reply.send({ status: "ok" });
  });
}
