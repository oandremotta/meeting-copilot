export interface TranscriptionSegment {
  id: string;
  sessionId: string;
  text: string;
  translation?: string;
  startTime: number;
  endTime: number;
  confidence: number;
  language: string;
  createdAt: string;
}

export interface TranscriptionResult {
  text: string;
  segments: Array<{
    text: string;
    start: number;
    end: number;
    confidence: number;
  }>;
  language: string;
}
