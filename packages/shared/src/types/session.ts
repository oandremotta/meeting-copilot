export interface Session {
  id: string;
  title: string;
  language: Language;
  status: SessionStatus;
  createdAt: string;
  updatedAt: string;
  endedAt?: string;
}

export type Language = "pt-BR" | "en-US";

export type SessionStatus = "active" | "paused" | "ended";

export interface CreateSessionRequest {
  title?: string;
  language: Language;
}

export interface UpdateSessionRequest {
  title?: string;
  status?: SessionStatus;
}
