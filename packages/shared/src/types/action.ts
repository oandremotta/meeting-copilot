export interface Decision {
  id: string;
  sessionId: string;
  description: string;
  context?: string;
  createdAt: string;
  updatedAt: string;
}

export interface ActionItem {
  id: string;
  sessionId: string;
  description: string;
  assignee?: string;
  deadline?: string;
  status: ActionStatus;
  context?: string;
  createdAt: string;
  updatedAt: string;
}

export type ActionStatus = "pending" | "in_progress" | "completed" | "cancelled";

export interface DetectedItem {
  type: "decision" | "action" | "deadline" | "assignee";
  text: string;
  confidence: number;
  extractedValue?: string;
}
