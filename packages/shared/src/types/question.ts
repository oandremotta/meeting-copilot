export interface SuggestedQuestion {
  id: string;
  sessionId: string;
  question: string;
  category: QuestionCategory;
  context?: string;
  createdAt: string;
}

export type QuestionCategory =
  | "clarification"
  | "follow-up"
  | "decision"
  | "action"
  | "timeline"
  | "responsibility";

export interface QuestionTemplate {
  id: string;
  category: QuestionCategory;
  templatePtBr: string;
  templateEnUs: string;
}
