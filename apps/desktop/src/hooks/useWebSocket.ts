import { useState, useEffect, useCallback, useRef } from "react";
import type {
  WebSocketMessage,
  TranscriptionPayload,
  TranslationPayload,
  QuestionPayload,
  DetectionPayload,
  ErrorPayload,
  StatusPayload,
  Language,
} from "@meeting-copilot/shared";
import { useApiConfig } from "./useApiConfig";

type MessageHandler = {
  onTranscription?: (payload: TranscriptionPayload) => void;
  onTranslation?: (payload: TranslationPayload) => void;
  onQuestion?: (payload: QuestionPayload) => void;
  onDetection?: (payload: DetectionPayload) => void;
  onError?: (payload: ErrorPayload) => void;
  onStatus?: (payload: StatusPayload) => void;
};

export function useWebSocket(handlers: MessageHandler) {
  const { config } = useApiConfig();
  const [isConnected, setIsConnected] = useState(false);
  const wsRef = useRef<WebSocket | null>(null);
  const handlersRef = useRef(handlers);

  useEffect(() => {
    handlersRef.current = handlers;
  }, [handlers]);

  const connect = useCallback(() => {
    if (wsRef.current?.readyState === WebSocket.OPEN) {
      return;
    }

    const ws = new WebSocket(config.wsUrl);

    ws.onopen = () => {
      setIsConnected(true);
    };

    ws.onclose = () => {
      setIsConnected(false);
      wsRef.current = null;
    };

    ws.onerror = (error) => {
      console.error("WebSocket error:", error);
      setIsConnected(false);
    };

    ws.onmessage = (event) => {
      try {
        const message = JSON.parse(event.data) as WebSocketMessage;

        switch (message.type) {
          case "transcription":
            handlersRef.current.onTranscription?.(message.payload as TranscriptionPayload);
            break;
          case "translation":
            handlersRef.current.onTranslation?.(message.payload as TranslationPayload);
            break;
          case "question":
            handlersRef.current.onQuestion?.(message.payload as QuestionPayload);
            break;
          case "detection":
            handlersRef.current.onDetection?.(message.payload as DetectionPayload);
            break;
          case "error":
            handlersRef.current.onError?.(message.payload as ErrorPayload);
            break;
          case "status":
            handlersRef.current.onStatus?.(message.payload as StatusPayload);
            break;
        }
      } catch (error) {
        console.error("Error parsing WebSocket message:", error);
      }
    };

    wsRef.current = ws;
  }, [config.wsUrl]);

  const disconnect = useCallback(() => {
    if (wsRef.current) {
      wsRef.current.close();
      wsRef.current = null;
      setIsConnected(false);
    }
  }, []);

  const send = useCallback(<T>(type: string, payload: T) => {
    if (wsRef.current?.readyState === WebSocket.OPEN) {
      wsRef.current.send(
        JSON.stringify({
          type,
          payload,
          timestamp: Date.now(),
        })
      );
    }
  }, []);

  const startSession = useCallback(
    (sessionId: string, language: Language) => {
      send("session_start", { sessionId, language });
    },
    [send]
  );

  const pauseSession = useCallback(
    (sessionId: string) => {
      send("session_pause", { sessionId });
    },
    [send]
  );

  const resumeSession = useCallback(
    (sessionId: string) => {
      send("session_resume", { sessionId });
    },
    [send]
  );

  const endSession = useCallback(
    (sessionId: string) => {
      send("session_end", { sessionId });
    },
    [send]
  );

  const sendAudioChunk = useCallback(
    (sessionId: string, data: string, sampleRate: number, channels: number) => {
      send("audio_chunk", {
        sessionId,
        data,
        sampleRate,
        channels,
        format: "pcm16",
      });
    },
    [send]
  );

  useEffect(() => {
    return () => {
      disconnect();
    };
  }, [disconnect]);

  return {
    isConnected,
    connect,
    disconnect,
    startSession,
    pauseSession,
    resumeSession,
    endSession,
    sendAudioChunk,
  };
}
