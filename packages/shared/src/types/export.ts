import type { Session } from "./session.js";
import type { TranscriptionSegment } from "./transcription.js";
import type { SuggestedQuestion } from "./question.js";
import type { Decision, ActionItem } from "./action.js";

export interface MeetingReport {
  session: Session;
  transcriptions: TranscriptionSegment[];
  questions: SuggestedQuestion[];
  decisions: Decision[];
  actions: ActionItem[];
  exportedAt: string;
}

export type ExportFormat = "markdown" | "json";
