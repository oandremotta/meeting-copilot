import type { SuggestedQuestion, QuestionCategory } from "@meeting-copilot/shared";
import { generateQuestionId, nowIso } from "@meeting-copilot/shared";
import { getDatabase } from "../database.js";

export function createQuestion(
  sessionId: string,
  question: string,
  category: QuestionCategory,
  context?: string
): SuggestedQuestion {
  const db = getDatabase();
  const now = nowIso();

  const item: SuggestedQuestion = {
    id: generateQuestionId(),
    sessionId,
    question,
    category,
    context,
    createdAt: now,
  };

  const stmt = db.prepare(`
    INSERT INTO suggested_questions (id, session_id, question, category, context, created_at)
    VALUES (?, ?, ?, ?, ?, ?)
  `);

  stmt.run(
    item.id,
    item.sessionId,
    item.question,
    item.category,
    item.context || null,
    item.createdAt
  );

  return item;
}

export function getQuestionsBySession(sessionId: string): SuggestedQuestion[] {
  const db = getDatabase();
  const stmt = db.prepare(`
    SELECT id, session_id as sessionId, question, category, context, created_at as createdAt
    FROM suggested_questions
    WHERE session_id = ?
    ORDER BY created_at DESC
  `);

  return stmt.all(sessionId) as SuggestedQuestion[];
}

export function deleteQuestion(id: string): boolean {
  const db = getDatabase();
  const stmt = db.prepare("DELETE FROM suggested_questions WHERE id = ?");
  const result = stmt.run(id);
  return result.changes > 0;
}
