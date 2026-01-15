import { useState } from "react";
import type { SuggestedQuestion } from "@meeting-copilot/shared";
import styles from "./QuestionsPanel.module.css";

interface QuestionsPanelProps {
  questions: SuggestedQuestion[];
}

const CATEGORY_LABELS: Record<string, string> = {
  clarification: "Clarification",
  "follow-up": "Follow-up",
  decision: "Decision",
  action: "Action",
  timeline: "Timeline",
  responsibility: "Responsibility",
};

const CATEGORY_COLORS: Record<string, string> = {
  clarification: "#3b82f6",
  "follow-up": "#8b5cf6",
  decision: "#22c55e",
  action: "#f59e0b",
  timeline: "#ef4444",
  responsibility: "#ec4899",
};

export function QuestionsPanel({ questions }: QuestionsPanelProps) {
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const handleCopy = async (question: SuggestedQuestion) => {
    try {
      await navigator.clipboard.writeText(question.question);
      setCopiedId(question.id);
      setTimeout(() => setCopiedId(null), 2000);
    } catch (err) {
      console.error("Failed to copy:", err);
    }
  };

  return (
    <div className={styles.panel}>
      <div className={styles.header}>
        <h3 className={styles.title}>Suggested Questions</h3>
        <span className={styles.count}>{questions.length}</span>
      </div>

      <div className={styles.content}>
        {questions.length === 0 ? (
          <div className={styles.empty}>
            <p>No questions suggested yet.</p>
            <p className={styles.hint}>
              Questions will appear based on the conversation.
            </p>
          </div>
        ) : (
          questions.map((question) => (
            <div key={question.id} className={styles.card}>
              <div className={styles.cardHeader}>
                <span
                  className={styles.category}
                  style={{
                    backgroundColor: CATEGORY_COLORS[question.category] || "#666",
                  }}
                >
                  {CATEGORY_LABELS[question.category] || question.category}
                </span>
                <button
                  className={styles.copyButton}
                  onClick={() => handleCopy(question)}
                >
                  {copiedId === question.id ? "Copied!" : "Copy"}
                </button>
              </div>
              <p className={styles.question}>{question.question}</p>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
