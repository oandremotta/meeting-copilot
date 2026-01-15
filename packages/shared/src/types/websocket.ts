import type { TranscriptionSegment } from "./transcription.js";
import type { SuggestedQuestion } from "./question.js";
import type { Decision, ActionItem, DetectedItem } from "./action.js";
import type { Language } from "./session.js";

export type WebSocketMessageType =
  | "audio_chunk"
  | "transcription"
  | "translation"
  | "question"
  | "detection"
  | "session_start"
  | "session_pause"
  | "session_resume"
  | "session_end"
  | "error"
  | "status"
  | "ping"
  | "pong";

export interface WebSocketMessage<T = unknown> {
  type: WebSocketMessageType;
  payload: T;
  timestamp: number;
}

export interface AudioChunkPayload {
  sessionId: string;
  data: string;
  sampleRate: number;
  channels: number;
  format: "pcm16" | "opus";
}

export interface TranscriptionPayload {
  sessionId: string;
  segment: TranscriptionSegment;
  isFinal: boolean;
}

export interface TranslationPayload {
  sessionId: string;
  segmentId: string;
  originalText: string;
  translatedText: string;
  sourceLanguage: Language;
  targetLanguage: Language;
}

export interface QuestionPayload {
  sessionId: string;
  question: SuggestedQuestion;
}

export interface DetectionPayload {
  sessionId: string;
  items: DetectedItem[];
  decision?: Decision;
  action?: ActionItem;
}

export interface SessionStartPayload {
  sessionId: string;
  language: Language;
}

export interface SessionControlPayload {
  sessionId: string;
}

export interface ErrorPayload {
  code: string;
  message: string;
  details?: unknown;
}

export interface StatusPayload {
  apiOnline: boolean;
  whisperAvailable: boolean;
  voskAvailable: boolean;
  activeSession?: string;
}
