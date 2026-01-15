import type { DetectedItem } from "../types/action.js";
import { parseDeadline } from "./time.js";

const DECISION_PATTERNS = [
  /decid[iu]mos?\s+(?:que\s+)?(.+)/i,
  /ficou\s+decidido\s+(?:que\s+)?(.+)/i,
  /a\s+decis[aã]o\s+(?:é|foi)\s+(.+)/i,
  /we\s+decided\s+(?:to\s+|that\s+)?(.+)/i,
  /the\s+decision\s+is\s+(.+)/i,
  /let'?s\s+go\s+with\s+(.+)/i,
  /vamos\s+(?:de|com)\s+(.+)/i,
];

const ACTION_PATTERNS = [
  /(?:você|tu|ele|ela|[A-Z][a-z]+)\s+(?:vai|deve|precisa|tem\s+que)\s+(.+)/i,
  /(?:you|he|she|[A-Z][a-z]+)\s+(?:will|should|must|need\s+to)\s+(.+)/i,
  /(?:preciso|precisamos|vou|vamos)\s+(.+)/i,
  /(?:i|we)\s+(?:need\s+to|will|must)\s+(.+)/i,
  /action\s*(?:item)?[:\s]+(.+)/i,
  /a[çc][aã]o[:\s]+(.+)/i,
  /tarefa[:\s]+(.+)/i,
  /task[:\s]+(.+)/i,
  /to-?do[:\s]+(.+)/i,
];

const ASSIGNEE_PATTERNS = [
  /(?:responsável|responsavel)[:\s]+([A-Z][a-záàâãéèêíïóôõöúç]+(?:\s+[A-Z][a-záàâãéèêíïóôõöúç]+)?)/i,
  /(?:assigned\s+to|owner)[:\s]+([A-Z][a-z]+(?:\s+[A-Z][a-z]+)?)/i,
  /([A-Z][a-záàâãéèêíïóôõöúç]+)\s+(?:vai|fica\s+responsável|é\s+o\s+responsável)/i,
  /([A-Z][a-z]+)\s+(?:will\s+(?:be\s+)?(?:responsible|handle|take\s+care))/i,
];

const DEADLINE_PATTERNS = [
  /até\s+(.+?)(?:\.|,|$)/i,
  /prazo[:\s]+(.+?)(?:\.|,|$)/i,
  /deadline[:\s]+(.+?)(?:\.|,|$)/i,
  /by\s+(.+?)(?:\.|,|$)/i,
  /until\s+(.+?)(?:\.|,|$)/i,
  /due\s+(?:date|by)?[:\s]+(.+?)(?:\.|,|$)/i,
];

export function detectItems(text: string): DetectedItem[] {
  const items: DetectedItem[] = [];

  for (const pattern of DECISION_PATTERNS) {
    const match = text.match(pattern);
    if (match) {
      items.push({
        type: "decision",
        text: match[0],
        confidence: 0.8,
        extractedValue: match[1]?.trim(),
      });
      break;
    }
  }

  for (const pattern of ACTION_PATTERNS) {
    const match = text.match(pattern);
    if (match) {
      items.push({
        type: "action",
        text: match[0],
        confidence: 0.7,
        extractedValue: match[1]?.trim(),
      });
      break;
    }
  }

  for (const pattern of ASSIGNEE_PATTERNS) {
    const match = text.match(pattern);
    if (match) {
      items.push({
        type: "assignee",
        text: match[0],
        confidence: 0.75,
        extractedValue: match[1]?.trim(),
      });
      break;
    }
  }

  for (const pattern of DEADLINE_PATTERNS) {
    const match = text.match(pattern);
    if (match) {
      const deadlineText = match[1]?.trim();
      const parsedDate = parseDeadline(deadlineText || "");
      items.push({
        type: "deadline",
        text: match[0],
        confidence: parsedDate ? 0.85 : 0.5,
        extractedValue: parsedDate ? parsedDate.toISOString() : deadlineText,
      });
      break;
    }
  }

  return items;
}

export function hasDecisionIndicators(text: string): boolean {
  return DECISION_PATTERNS.some((pattern) => pattern.test(text));
}

export function hasActionIndicators(text: string): boolean {
  return ACTION_PATTERNS.some((pattern) => pattern.test(text));
}
