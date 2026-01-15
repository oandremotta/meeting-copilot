import type { FastifyInstance, FastifyRequest, FastifyReply } from "fastify";
import type { CreateSessionRequest, UpdateSessionRequest, ExportFormat } from "@meeting-copilot/shared";
import {
  createSession,
  getSession,
  getAllSessions,
  updateSession,
  deleteSession,
  getSegmentsBySession,
  getQuestionsBySession,
  getDecisionsBySession,
  getActionsBySession,
} from "../db/index.js";
import { exportSession } from "../services/index.js";

export async function sessionRoutes(fastify: FastifyInstance) {
  fastify.post<{ Body: CreateSessionRequest }>(
    "/sessions",
    async (request, reply) => {
      const session = createSession(request.body);
      return reply.code(201).send(session);
    }
  );

  fastify.get("/sessions", async (_request, reply) => {
    const sessions = getAllSessions();
    return reply.send(sessions);
  });

  fastify.get<{ Params: { id: string } }>(
    "/sessions/:id",
    async (request, reply) => {
      const session = getSession(request.params.id);
      if (!session) {
        return reply.code(404).send({ error: "Session not found" });
      }
      return reply.send(session);
    }
  );

  fastify.patch<{ Params: { id: string }; Body: UpdateSessionRequest }>(
    "/sessions/:id",
    async (request, reply) => {
      const session = updateSession(request.params.id, request.body);
      if (!session) {
        return reply.code(404).send({ error: "Session not found" });
      }
      return reply.send(session);
    }
  );

  fastify.delete<{ Params: { id: string } }>(
    "/sessions/:id",
    async (request, reply) => {
      const deleted = deleteSession(request.params.id);
      if (!deleted) {
        return reply.code(404).send({ error: "Session not found" });
      }
      return reply.code(204).send();
    }
  );

  fastify.get<{ Params: { id: string } }>(
    "/sessions/:id/transcriptions",
    async (request, reply) => {
      const transcriptions = getSegmentsBySession(request.params.id);
      return reply.send(transcriptions);
    }
  );

  fastify.get<{ Params: { id: string } }>(
    "/sessions/:id/questions",
    async (request, reply) => {
      const questions = getQuestionsBySession(request.params.id);
      return reply.send(questions);
    }
  );

  fastify.get<{ Params: { id: string } }>(
    "/sessions/:id/decisions",
    async (request, reply) => {
      const decisions = getDecisionsBySession(request.params.id);
      return reply.send(decisions);
    }
  );

  fastify.get<{ Params: { id: string } }>(
    "/sessions/:id/actions",
    async (request, reply) => {
      const actions = getActionsBySession(request.params.id);
      return reply.send(actions);
    }
  );

  fastify.get<{ Params: { id: string }; Querystring: { format?: string } }>(
    "/sessions/:id/export",
    async (request, reply) => {
      const format = (request.query.format || "markdown") as ExportFormat;
      const content = exportSession(request.params.id, format);

      if (!content) {
        return reply.code(404).send({ error: "Session not found" });
      }

      const contentType = format === "json" ? "application/json" : "text/markdown";
      const extension = format === "json" ? "json" : "md";

      return reply
        .header("Content-Type", contentType)
        .header(
          "Content-Disposition",
          `attachment; filename="meeting-report.${extension}"`
        )
        .send(content);
    }
  );
}
