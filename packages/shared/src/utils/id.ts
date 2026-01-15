export function generateId(): string {
  const timestamp = Date.now().toString(36);
  const randomPart = Math.random().toString(36).substring(2, 10);
  return `${timestamp}-${randomPart}`;
}

export function generateSessionId(): string {
  return `session-${generateId()}`;
}

export function generateSegmentId(): string {
  return `seg-${generateId()}`;
}

export function generateQuestionId(): string {
  return `q-${generateId()}`;
}

export function generateActionId(): string {
  return `action-${generateId()}`;
}

export function generateDecisionId(): string {
  return `dec-${generateId()}`;
}
