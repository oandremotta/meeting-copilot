import type { DetectedItem, Decision, ActionItem } from "@meeting-copilot/shared";
import {
  detectItems,
  hasDecisionIndicators,
  hasActionIndicators,
  generateDecisionId,
  generateActionId,
  nowIso,
} from "@meeting-copilot/shared";

export interface DetectionResult {
  items: DetectedItem[];
  decision?: Decision;
  action?: ActionItem;
}

export function analyzeText(sessionId: string, text: string): DetectionResult {
  const items = detectItems(text);
  const result: DetectionResult = { items };

  const decisionItem = items.find((i) => i.type === "decision");
  if (decisionItem && decisionItem.extractedValue) {
    const now = nowIso();
    result.decision = {
      id: generateDecisionId(),
      sessionId,
      description: decisionItem.extractedValue,
      context: text,
      createdAt: now,
      updatedAt: now,
    };
  }

  const actionItem = items.find((i) => i.type === "action");
  if (actionItem && actionItem.extractedValue) {
    const now = nowIso();
    const assigneeItem = items.find((i) => i.type === "assignee");
    const deadlineItem = items.find((i) => i.type === "deadline");

    result.action = {
      id: generateActionId(),
      sessionId,
      description: actionItem.extractedValue,
      assignee: assigneeItem?.extractedValue,
      deadline: deadlineItem?.extractedValue,
      status: "pending",
      context: text,
      createdAt: now,
      updatedAt: now,
    };
  }

  return result;
}
