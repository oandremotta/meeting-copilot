import type { WebSocket } from "ws";
import type {
  WebSocketMessage,
  AudioChunkPayload,
  SessionStartPayload,
  SessionControlPayload,
  TranscriptionPayload,
  TranslationPayload,
  QuestionPayload,
  DetectionPayload,
  ErrorPayload,
  Language,
} from "@meeting-copilot/shared";
import {
  startSession,
  pauseSession,
  resumeSession,
  endSession,
  getActiveSession,
  addAudioChunk,
  getAndClearAudioBuffer,
  getAudioElapsedTime,
  getWebMHeader,
  cleanupSocket,
} from "./session-manager.js";
import { processAudioChunk } from "./audio-processor.js";
import { transcribeAudio, translateText, generateQuestions, analyzeText } from "../services/index.js";
import {
  updateSession,
  createTranscriptionSegment,
  updateSegmentTranslation,
  createQuestion,
  createDecision,
  createActionItem,
} from "../db/index.js";
import { config } from "../config.js";

const processingIntervals = new Map<WebSocket, NodeJS.Timeout>();

function send<T>(socket: WebSocket, type: string, payload: T): void {
  if (socket.readyState === socket.OPEN) {
    const message: WebSocketMessage<T> = {
      type: type as WebSocketMessage["type"],
      payload,
      timestamp: Date.now(),
    };
    socket.send(JSON.stringify(message));
  }
}

function sendError(socket: WebSocket, code: string, message: string): void {
  send<ErrorPayload>(socket, "error", { code, message });
}

export function handleMessage(socket: WebSocket, data: string): void {
  try {
    const message = JSON.parse(data) as WebSocketMessage;

    switch (message.type) {
      case "session_start":
        handleSessionStart(socket, message.payload as SessionStartPayload);
        break;

      case "session_pause":
        handleSessionPause(socket, message.payload as SessionControlPayload);
        break;

      case "session_resume":
        handleSessionResume(socket, message.payload as SessionControlPayload);
        break;

      case "session_end":
        handleSessionEnd(socket, message.payload as SessionControlPayload);
        break;

      case "audio_chunk":
        handleAudioChunk(socket, message.payload as AudioChunkPayload);
        break;

      case "ping":
        send(socket, "pong", {});
        break;

      default:
        sendError(socket, "UNKNOWN_MESSAGE", `Unknown message type: ${message.type}`);
    }
  } catch (error) {
    console.error("Error handling message:", error);
    sendError(socket, "PARSE_ERROR", "Failed to parse message");
  }
}

function handleSessionStart(socket: WebSocket, payload: SessionStartPayload): void {
  const success = startSession(socket, payload.sessionId, payload.language);

  if (!success) {
    sendError(socket, "SESSION_NOT_FOUND", "Session not found");
    return;
  }

  updateSession(payload.sessionId, { status: "active" });

  startProcessingInterval(socket);

  send(socket, "status", {
    apiOnline: true,
    whisperAvailable: true,
    voskAvailable: false,
    activeSession: payload.sessionId,
  });
}

function handleSessionPause(socket: WebSocket, _payload: SessionControlPayload): void {
  const session = getActiveSession(socket);
  if (!session) {
    sendError(socket, "NO_ACTIVE_SESSION", "No active session");
    return;
  }

  pauseSession(socket);
  updateSession(session.sessionId, { status: "paused" });

  send(socket, "status", {
    apiOnline: true,
    whisperAvailable: true,
    voskAvailable: false,
    activeSession: session.sessionId,
  });
}

function handleSessionResume(socket: WebSocket, _payload: SessionControlPayload): void {
  const session = getActiveSession(socket);
  if (!session) {
    sendError(socket, "NO_ACTIVE_SESSION", "No active session");
    return;
  }

  resumeSession(socket);
  updateSession(session.sessionId, { status: "active" });

  send(socket, "status", {
    apiOnline: true,
    whisperAvailable: true,
    voskAvailable: false,
    activeSession: session.sessionId,
  });
}

function handleSessionEnd(socket: WebSocket, _payload: SessionControlPayload): void {
  const sessionId = endSession(socket);
  if (!sessionId) {
    sendError(socket, "NO_ACTIVE_SESSION", "No active session");
    return;
  }

  stopProcessingInterval(socket);
  updateSession(sessionId, { status: "ended" });

  send(socket, "status", {
    apiOnline: true,
    whisperAvailable: true,
    voskAvailable: false,
  });
}

function handleAudioChunk(socket: WebSocket, payload: AudioChunkPayload): void {
  const session = getActiveSession(socket);
  if (!session) {
    sendError(socket, "NO_ACTIVE_SESSION", "No active session");
    return;
  }

  if (session.isPaused) {
    return;
  }

  try {
    console.log(`Received audio chunk: ${payload.data.length} chars`);
    const processedChunk = processAudioChunk(payload.data);
    console.log(`Processed chunk size: ${processedChunk.length} bytes`);
    addAudioChunk(socket, processedChunk);
  } catch (error) {
    console.error("Error processing audio chunk:", error);
  }
}

function startProcessingInterval(socket: WebSocket): void {
  stopProcessingInterval(socket);

  const interval = setInterval(async () => {
    await processAudioBuffer(socket);
  }, config.audioChunkDuration);

  processingIntervals.set(socket, interval);
}

function stopProcessingInterval(socket: WebSocket): void {
  const interval = processingIntervals.get(socket);
  if (interval) {
    clearInterval(interval);
    processingIntervals.delete(socket);
  }
}

async function processAudioBuffer(socket: WebSocket): Promise<void> {
  const session = getActiveSession(socket);
  if (!session || session.isPaused) {
    return;
  }

  const audioBuffer = getAndClearAudioBuffer(socket);
  if (!audioBuffer || audioBuffer.length < 1000) {
    console.log(`Audio buffer too small or empty: ${audioBuffer?.length || 0} bytes`);
    return;
  }

  console.log(`Processing audio buffer: ${audioBuffer.length} bytes`);

  try {
    // Audio is in WebM format - Whisper can handle it directly
    const elapsedTime = getAudioElapsedTime(socket);
    const startTime = Math.max(0, elapsedTime - config.audioChunkDuration / 1000);

    const result = await transcribeAudio(audioBuffer, session.language);

    // Skip if no text (Python already filters low confidence segments)
    if (!result.text.trim()) {
      console.log("No text transcribed, skipping");
      return;
    }

    const segment = createTranscriptionSegment(
      session.sessionId,
      result.text,
      startTime,
      elapsedTime,
      result.language,
      result.segments[0]?.confidence || 0.9
    );

    send<TranscriptionPayload>(socket, "transcription", {
      sessionId: session.sessionId,
      segment,
      isFinal: true,
    });

    const targetLanguage: Language = session.language === "pt-BR" ? "en-US" : "pt-BR";
    const translatedText = await translateText(result.text, session.language, targetLanguage);

    updateSegmentTranslation(segment.id, translatedText);

    send<TranslationPayload>(socket, "translation", {
      sessionId: session.sessionId,
      segmentId: segment.id,
      originalText: result.text,
      translatedText,
      sourceLanguage: session.language,
      targetLanguage,
    });

    const questions = await generateQuestions(session.sessionId, result.text, session.language);

    for (const q of questions) {
      createQuestion(session.sessionId, q.question, q.category, result.text);
      send<QuestionPayload>(socket, "question", {
        sessionId: session.sessionId,
        question: q,
      });
    }

    const detection = analyzeText(session.sessionId, result.text);

    if (detection.items.length > 0) {
      if (detection.decision) {
        createDecision(
          session.sessionId,
          detection.decision.description,
          detection.decision.context
        );
      }

      if (detection.action) {
        createActionItem(
          session.sessionId,
          detection.action.description,
          detection.action.assignee,
          detection.action.deadline,
          detection.action.context
        );
      }

      send<DetectionPayload>(socket, "detection", {
        sessionId: session.sessionId,
        items: detection.items,
        decision: detection.decision,
        action: detection.action,
      });
    }
  } catch (error) {
    console.error("Error processing audio:", error);
  }
}

export function handleClose(socket: WebSocket): void {
  stopProcessingInterval(socket);
  const sessionId = endSession(socket);
  if (sessionId) {
    updateSession(sessionId, { status: "ended" });
  }
  cleanupSocket(socket);
}
