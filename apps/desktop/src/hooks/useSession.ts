import { useState, useCallback } from "react";
import type {
  Session,
  CreateSessionRequest,
  Language,
  TranscriptionSegment,
  SuggestedQuestion,
  Decision,
  ActionItem,
} from "@meeting-copilot/shared";
import { useApiConfig } from "./useApiConfig";

export function useSession() {
  const { config } = useApiConfig();
  const [currentSession, setCurrentSession] = useState<Session | null>(null);
  const [transcriptions, setTranscriptions] = useState<TranscriptionSegment[]>([]);
  const [translations, setTranslations] = useState<Map<string, string>>(new Map());
  const [questions, setQuestions] = useState<SuggestedQuestion[]>([]);
  const [decisions, setDecisions] = useState<Decision[]>([]);
  const [actions, setActions] = useState<ActionItem[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const createSession = useCallback(
    async (language: Language, title?: string): Promise<Session | null> => {
      setIsLoading(true);
      setError(null);

      try {
        const body: CreateSessionRequest = { language, title };
        const response = await fetch(`${config.baseUrl}/api/sessions`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(body),
        });

        if (!response.ok) {
          throw new Error("Failed to create session");
        }

        const session = await response.json();
        setCurrentSession(session);
        setTranscriptions([]);
        setTranslations(new Map());
        setQuestions([]);
        setDecisions([]);
        setActions([]);
        return session;
      } catch (err) {
        const message = err instanceof Error ? err.message : "Unknown error";
        setError(message);
        return null;
      } finally {
        setIsLoading(false);
      }
    },
    [config.baseUrl]
  );

  const updateSessionStatus = useCallback(
    async (status: "active" | "paused" | "ended") => {
      if (!currentSession) return;

      try {
        const response = await fetch(
          `${config.baseUrl}/api/sessions/${currentSession.id}`,
          {
            method: "PATCH",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ status }),
          }
        );

        if (response.ok) {
          const updated = await response.json();
          setCurrentSession(updated);
        }
      } catch (err) {
        console.error("Failed to update session:", err);
      }
    },
    [config.baseUrl, currentSession]
  );

  const addTranscription = useCallback((segment: TranscriptionSegment) => {
    setTranscriptions((prev) => [...prev, segment]);
  }, []);

  const addTranslation = useCallback((segmentId: string, translation: string) => {
    setTranslations((prev) => new Map(prev).set(segmentId, translation));
  }, []);

  const addQuestion = useCallback((question: SuggestedQuestion) => {
    setQuestions((prev) => [question, ...prev]);
  }, []);

  const addDecision = useCallback((decision: Decision) => {
    setDecisions((prev) => [decision, ...prev]);
  }, []);

  const addAction = useCallback((action: ActionItem) => {
    setActions((prev) => [action, ...prev]);
  }, []);

  const updateDecisionText = useCallback(
    async (id: string, description: string) => {
      try {
        const response = await fetch(`${config.baseUrl}/api/decisions/${id}`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ description }),
        });

        if (response.ok) {
          setDecisions((prev) =>
            prev.map((d) => (d.id === id ? { ...d, description } : d))
          );
        }
      } catch (err) {
        console.error("Failed to update decision:", err);
      }
    },
    [config.baseUrl]
  );

  const deleteDecision = useCallback(
    async (id: string) => {
      try {
        const response = await fetch(`${config.baseUrl}/api/decisions/${id}`, {
          method: "DELETE",
        });

        if (response.ok) {
          setDecisions((prev) => prev.filter((d) => d.id !== id));
        }
      } catch (err) {
        console.error("Failed to delete decision:", err);
      }
    },
    [config.baseUrl]
  );

  const updateAction = useCallback(
    async (
      id: string,
      updates: Partial<Pick<ActionItem, "description" | "assignee" | "deadline" | "status">>
    ) => {
      try {
        const response = await fetch(`${config.baseUrl}/api/actions/${id}`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(updates),
        });

        if (response.ok) {
          setActions((prev) =>
            prev.map((a) => (a.id === id ? { ...a, ...updates } : a))
          );
        }
      } catch (err) {
        console.error("Failed to update action:", err);
      }
    },
    [config.baseUrl]
  );

  const deleteAction = useCallback(
    async (id: string) => {
      try {
        const response = await fetch(`${config.baseUrl}/api/actions/${id}`, {
          method: "DELETE",
        });

        if (response.ok) {
          setActions((prev) => prev.filter((a) => a.id !== id));
        }
      } catch (err) {
        console.error("Failed to delete action:", err);
      }
    },
    [config.baseUrl]
  );

  const exportSession = useCallback(
    async (format: "markdown" | "json"): Promise<string | null> => {
      if (!currentSession) return null;

      try {
        const response = await fetch(
          `${config.baseUrl}/api/sessions/${currentSession.id}/export?format=${format}`
        );

        if (response.ok) {
          return await response.text();
        }
        return null;
      } catch (err) {
        console.error("Failed to export session:", err);
        return null;
      }
    },
    [config.baseUrl, currentSession]
  );

  const clearSession = useCallback(() => {
    setCurrentSession(null);
    setTranscriptions([]);
    setTranslations(new Map());
    setQuestions([]);
    setDecisions([]);
    setActions([]);
  }, []);

  return {
    currentSession,
    transcriptions,
    translations,
    questions,
    decisions,
    actions,
    isLoading,
    error,
    createSession,
    updateSessionStatus,
    addTranscription,
    addTranslation,
    addQuestion,
    addDecision,
    addAction,
    updateDecisionText,
    deleteDecision,
    updateAction,
    deleteAction,
    exportSession,
    clearSession,
  };
}
