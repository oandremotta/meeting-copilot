import type { TranscriptionSegment } from "@meeting-copilot/shared";
import { generateSegmentId, nowIso } from "@meeting-copilot/shared";
import { getDatabase } from "../database.js";

export function createTranscriptionSegment(
  sessionId: string,
  text: string,
  startTime: number,
  endTime: number,
  language: string,
  confidence: number = 1.0
): TranscriptionSegment {
  const db = getDatabase();
  const now = nowIso();

  const segment: TranscriptionSegment = {
    id: generateSegmentId(),
    sessionId,
    text,
    startTime,
    endTime,
    confidence,
    language,
    createdAt: now,
  };

  const stmt = db.prepare(`
    INSERT INTO transcription_segments (id, session_id, text, start_time, end_time, confidence, language, created_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?)
  `);

  stmt.run(
    segment.id,
    segment.sessionId,
    segment.text,
    segment.startTime,
    segment.endTime,
    segment.confidence,
    segment.language,
    segment.createdAt
  );

  return segment;
}

export function updateSegmentTranslation(id: string, translation: string): boolean {
  const db = getDatabase();
  const stmt = db.prepare("UPDATE transcription_segments SET translation = ? WHERE id = ?");
  const result = stmt.run(translation, id);
  return result.changes > 0;
}

export function getSegmentsBySession(sessionId: string): TranscriptionSegment[] {
  const db = getDatabase();
  const stmt = db.prepare(`
    SELECT id, session_id as sessionId, text, translation, start_time as startTime,
           end_time as endTime, confidence, language, created_at as createdAt
    FROM transcription_segments
    WHERE session_id = ?
    ORDER BY start_time ASC
  `);

  return stmt.all(sessionId) as TranscriptionSegment[];
}

export function getSegment(id: string): TranscriptionSegment | null {
  const db = getDatabase();
  const stmt = db.prepare(`
    SELECT id, session_id as sessionId, text, translation, start_time as startTime,
           end_time as endTime, confidence, language, created_at as createdAt
    FROM transcription_segments WHERE id = ?
  `);

  const row = stmt.get(id) as TranscriptionSegment | undefined;
  return row || null;
}
