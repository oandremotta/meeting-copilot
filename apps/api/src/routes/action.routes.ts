import type { FastifyInstance } from "fastify";
import type { ActionStatus } from "@meeting-copilot/shared";
import {
  updateDecision,
  deleteDecision,
  updateActionItem,
  deleteActionItem,
} from "../db/index.js";

export async function actionRoutes(fastify: FastifyInstance) {
  fastify.patch<{
    Params: { id: string };
    Body: { description: string };
  }>("/decisions/:id", async (request, reply) => {
    const updated = updateDecision(request.params.id, request.body.description);
    if (!updated) {
      return reply.code(404).send({ error: "Decision not found" });
    }
    return reply.send({ success: true });
  });

  fastify.delete<{ Params: { id: string } }>(
    "/decisions/:id",
    async (request, reply) => {
      const deleted = deleteDecision(request.params.id);
      if (!deleted) {
        return reply.code(404).send({ error: "Decision not found" });
      }
      return reply.code(204).send();
    }
  );

  fastify.patch<{
    Params: { id: string };
    Body: {
      description?: string;
      assignee?: string;
      deadline?: string;
      status?: ActionStatus;
    };
  }>("/actions/:id", async (request, reply) => {
    const updated = updateActionItem(request.params.id, request.body);
    if (!updated) {
      return reply.code(404).send({ error: "Action not found" });
    }
    return reply.send({ success: true });
  });

  fastify.delete<{ Params: { id: string } }>(
    "/actions/:id",
    async (request, reply) => {
      const deleted = deleteActionItem(request.params.id);
      if (!deleted) {
        return reply.code(404).send({ error: "Action not found" });
      }
      return reply.code(204).send();
    }
  );
}
