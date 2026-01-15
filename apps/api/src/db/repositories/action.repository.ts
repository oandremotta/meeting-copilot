import type { Decision, ActionItem, ActionStatus } from "@meeting-copilot/shared";
import { generateDecisionId, generateActionId, nowIso } from "@meeting-copilot/shared";
import { getDatabase } from "../database.js";

export function createDecision(
  sessionId: string,
  description: string,
  context?: string
): Decision {
  const db = getDatabase();
  const now = nowIso();

  const item: Decision = {
    id: generateDecisionId(),
    sessionId,
    description,
    context,
    createdAt: now,
    updatedAt: now,
  };

  const stmt = db.prepare(`
    INSERT INTO decisions (id, session_id, description, context, created_at, updated_at)
    VALUES (?, ?, ?, ?, ?, ?)
  `);

  stmt.run(
    item.id,
    item.sessionId,
    item.description,
    item.context || null,
    item.createdAt,
    item.updatedAt
  );

  return item;
}

export function getDecisionsBySession(sessionId: string): Decision[] {
  const db = getDatabase();
  const stmt = db.prepare(`
    SELECT id, session_id as sessionId, description, context, created_at as createdAt, updated_at as updatedAt
    FROM decisions
    WHERE session_id = ?
    ORDER BY created_at DESC
  `);

  return stmt.all(sessionId) as Decision[];
}

export function updateDecision(id: string, description: string): boolean {
  const db = getDatabase();
  const now = nowIso();
  const stmt = db.prepare("UPDATE decisions SET description = ?, updated_at = ? WHERE id = ?");
  const result = stmt.run(description, now, id);
  return result.changes > 0;
}

export function deleteDecision(id: string): boolean {
  const db = getDatabase();
  const stmt = db.prepare("DELETE FROM decisions WHERE id = ?");
  const result = stmt.run(id);
  return result.changes > 0;
}

export function createActionItem(
  sessionId: string,
  description: string,
  assignee?: string,
  deadline?: string,
  context?: string
): ActionItem {
  const db = getDatabase();
  const now = nowIso();

  const item: ActionItem = {
    id: generateActionId(),
    sessionId,
    description,
    assignee,
    deadline,
    status: "pending",
    context,
    createdAt: now,
    updatedAt: now,
  };

  const stmt = db.prepare(`
    INSERT INTO action_items (id, session_id, description, assignee, deadline, status, context, created_at, updated_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);

  stmt.run(
    item.id,
    item.sessionId,
    item.description,
    item.assignee || null,
    item.deadline || null,
    item.status,
    item.context || null,
    item.createdAt,
    item.updatedAt
  );

  return item;
}

export function getActionsBySession(sessionId: string): ActionItem[] {
  const db = getDatabase();
  const stmt = db.prepare(`
    SELECT id, session_id as sessionId, description, assignee, deadline, status, context,
           created_at as createdAt, updated_at as updatedAt
    FROM action_items
    WHERE session_id = ?
    ORDER BY created_at DESC
  `);

  return stmt.all(sessionId) as ActionItem[];
}

export function updateActionItem(
  id: string,
  updates: { description?: string; assignee?: string; deadline?: string; status?: ActionStatus }
): boolean {
  const db = getDatabase();
  const now = nowIso();

  const fields: string[] = ["updated_at = ?"];
  const values: unknown[] = [now];

  if (updates.description !== undefined) {
    fields.push("description = ?");
    values.push(updates.description);
  }
  if (updates.assignee !== undefined) {
    fields.push("assignee = ?");
    values.push(updates.assignee || null);
  }
  if (updates.deadline !== undefined) {
    fields.push("deadline = ?");
    values.push(updates.deadline || null);
  }
  if (updates.status !== undefined) {
    fields.push("status = ?");
    values.push(updates.status);
  }

  values.push(id);

  const stmt = db.prepare(`UPDATE action_items SET ${fields.join(", ")} WHERE id = ?`);
  const result = stmt.run(...values);
  return result.changes > 0;
}

export function deleteActionItem(id: string): boolean {
  const db = getDatabase();
  const stmt = db.prepare("DELETE FROM action_items WHERE id = ?");
  const result = stmt.run(id);
  return result.changes > 0;
}
