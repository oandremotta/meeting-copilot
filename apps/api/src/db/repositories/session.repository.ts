import type {
  Session,
  CreateSessionRequest,
  UpdateSessionRequest,
} from "@meeting-copilot/shared";
import { generateSessionId, nowIso } from "@meeting-copilot/shared";
import { getDatabase } from "../database.js";

export function createSession(data: CreateSessionRequest): Session {
  const db = getDatabase();
  const now = nowIso();
  const session: Session = {
    id: generateSessionId(),
    title: data.title || `Meeting ${new Date().toLocaleDateString()}`,
    language: data.language,
    status: "active",
    createdAt: now,
    updatedAt: now,
  };

  const stmt = db.prepare(`
    INSERT INTO sessions (id, title, language, status, created_at, updated_at)
    VALUES (?, ?, ?, ?, ?, ?)
  `);

  stmt.run(
    session.id,
    session.title,
    session.language,
    session.status,
    session.createdAt,
    session.updatedAt
  );

  return session;
}

export function getSession(id: string): Session | null {
  const db = getDatabase();
  const stmt = db.prepare(`
    SELECT id, title, language, status, created_at as createdAt, updated_at as updatedAt, ended_at as endedAt
    FROM sessions WHERE id = ?
  `);

  const row = stmt.get(id) as Session | undefined;
  return row || null;
}

export function getAllSessions(): Session[] {
  const db = getDatabase();
  const stmt = db.prepare(`
    SELECT id, title, language, status, created_at as createdAt, updated_at as updatedAt, ended_at as endedAt
    FROM sessions ORDER BY created_at DESC
  `);

  return stmt.all() as Session[];
}

export function updateSession(id: string, data: UpdateSessionRequest): Session | null {
  const db = getDatabase();
  const now = nowIso();

  const updates: string[] = ["updated_at = ?"];
  const values: unknown[] = [now];

  if (data.title !== undefined) {
    updates.push("title = ?");
    values.push(data.title);
  }

  if (data.status !== undefined) {
    updates.push("status = ?");
    values.push(data.status);
    if (data.status === "ended") {
      updates.push("ended_at = ?");
      values.push(now);
    }
  }

  values.push(id);

  const stmt = db.prepare(`
    UPDATE sessions SET ${updates.join(", ")} WHERE id = ?
  `);

  const result = stmt.run(...values);

  if (result.changes === 0) {
    return null;
  }

  return getSession(id);
}

export function deleteSession(id: string): boolean {
  const db = getDatabase();
  const stmt = db.prepare("DELETE FROM sessions WHERE id = ?");
  const result = stmt.run(id);
  return result.changes > 0;
}
