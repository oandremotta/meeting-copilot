import type { WebSocket } from "ws";
import type { Language, Session } from "@meeting-copilot/shared";
import { getSession } from "../db/index.js";

interface ActiveSession {
  sessionId: string;
  language: Language;
  startTime: number;
  audioStartTime: number;
  isPaused: boolean;
  audioBuffer: Buffer[];
  webmHeader: Buffer | null; // Store WebM header for subsequent chunks
}

const activeSessions = new Map<WebSocket, ActiveSession>();
const sessionToSocket = new Map<string, WebSocket>();

export function startSession(
  socket: WebSocket,
  sessionId: string,
  language: Language
): boolean {
  const session = getSession(sessionId);
  if (!session) {
    return false;
  }

  const existingSocket = sessionToSocket.get(sessionId);
  if (existingSocket && existingSocket !== socket) {
    activeSessions.delete(existingSocket);
  }

  const now = Date.now();
  activeSessions.set(socket, {
    sessionId,
    language,
    startTime: now,
    audioStartTime: now,
    isPaused: false,
    audioBuffer: [],
    webmHeader: null,
  });

  sessionToSocket.set(sessionId, socket);
  return true;
}

export function pauseSession(socket: WebSocket): boolean {
  const session = activeSessions.get(socket);
  if (!session) {
    return false;
  }

  session.isPaused = true;
  return true;
}

export function resumeSession(socket: WebSocket): boolean {
  const session = activeSessions.get(socket);
  if (!session) {
    return false;
  }

  session.isPaused = false;
  session.audioStartTime = Date.now();
  return true;
}

export function endSession(socket: WebSocket): string | null {
  const session = activeSessions.get(socket);
  if (!session) {
    return null;
  }

  const sessionId = session.sessionId;
  activeSessions.delete(socket);
  sessionToSocket.delete(sessionId);
  return sessionId;
}

export function getActiveSession(socket: WebSocket): ActiveSession | null {
  return activeSessions.get(socket) || null;
}

// WebM magic bytes: 0x1A 0x45 0xDF 0xA3
const WEBM_MAGIC = Buffer.from([0x1a, 0x45, 0xdf, 0xa3]);

function isWebMHeader(chunk: Buffer): boolean {
  return chunk.length >= 4 && chunk.subarray(0, 4).equals(WEBM_MAGIC);
}

export function addAudioChunk(socket: WebSocket, chunk: Buffer): void {
  const session = activeSessions.get(socket);
  if (session && !session.isPaused) {
    // Store the first chunk as the WebM header (contains initialization data)
    if (session.webmHeader === null && isWebMHeader(chunk)) {
      session.webmHeader = chunk;
      console.log("WebM header captured, size:", chunk.length);
    }
    session.audioBuffer.push(chunk);
  }
}

export function getWebMHeader(socket: WebSocket): Buffer | null {
  const session = activeSessions.get(socket);
  return session?.webmHeader || null;
}

export function getAndClearAudioBuffer(socket: WebSocket): Buffer | null {
  const session = activeSessions.get(socket);
  if (!session || session.audioBuffer.length === 0) {
    return null;
  }

  const combined = Buffer.concat(session.audioBuffer);
  session.audioBuffer = [];
  return combined;
}

export function getAudioElapsedTime(socket: WebSocket): number {
  const session = activeSessions.get(socket);
  if (!session) {
    return 0;
  }

  return (Date.now() - session.audioStartTime) / 1000;
}

export function cleanupSocket(socket: WebSocket): void {
  const session = activeSessions.get(socket);
  if (session) {
    sessionToSocket.delete(session.sessionId);
    activeSessions.delete(socket);
  }
}
