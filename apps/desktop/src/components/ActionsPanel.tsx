import { useState } from "react";
import type { Decision, ActionItem, ActionStatus } from "@meeting-copilot/shared";
import styles from "./ActionsPanel.module.css";

interface ActionsPanelProps {
  decisions: Decision[];
  actions: ActionItem[];
  onUpdateDecision: (id: string, description: string) => void;
  onDeleteDecision: (id: string) => void;
  onUpdateAction: (
    id: string,
    updates: Partial<Pick<ActionItem, "description" | "assignee" | "deadline" | "status">>
  ) => void;
  onDeleteAction: (id: string) => void;
}

export function ActionsPanel({
  decisions,
  actions,
  onUpdateDecision,
  onDeleteDecision,
  onUpdateAction,
  onDeleteAction,
}: ActionsPanelProps) {
  const [editingDecision, setEditingDecision] = useState<string | null>(null);
  const [editingAction, setEditingAction] = useState<string | null>(null);

  const handleDecisionEdit = (decision: Decision, newText: string) => {
    if (newText.trim() && newText !== decision.description) {
      onUpdateDecision(decision.id, newText.trim());
    }
    setEditingDecision(null);
  };

  const handleStatusChange = (action: ActionItem, status: ActionStatus) => {
    onUpdateAction(action.id, { status });
  };

  return (
    <div className={styles.panel}>
      <div className={styles.header}>
        <h3 className={styles.title}>Decisions & Actions</h3>
      </div>

      <div className={styles.content}>
        <div className={styles.section}>
          <h4 className={styles.sectionTitle}>
            Decisions
            <span className={styles.badge}>{decisions.length}</span>
          </h4>

          {decisions.length === 0 ? (
            <p className={styles.empty}>No decisions detected yet.</p>
          ) : (
            <ul className={styles.list}>
              {decisions.map((decision) => (
                <li key={decision.id} className={styles.item}>
                  {editingDecision === decision.id ? (
                    <input
                      type="text"
                      className={styles.editInput}
                      defaultValue={decision.description}
                      autoFocus
                      onBlur={(e) => handleDecisionEdit(decision, e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === "Enter") {
                          handleDecisionEdit(decision, e.currentTarget.value);
                        } else if (e.key === "Escape") {
                          setEditingDecision(null);
                        }
                      }}
                    />
                  ) : (
                    <>
                      <span
                        className={styles.itemText}
                        onClick={() => setEditingDecision(decision.id)}
                      >
                        {decision.description}
                      </span>
                      <button
                        className={styles.deleteButton}
                        onClick={() => onDeleteDecision(decision.id)}
                      >
                        x
                      </button>
                    </>
                  )}
                </li>
              ))}
            </ul>
          )}
        </div>

        <div className={styles.section}>
          <h4 className={styles.sectionTitle}>
            Action Items
            <span className={styles.badge}>{actions.length}</span>
          </h4>

          {actions.length === 0 ? (
            <p className={styles.empty}>No action items detected yet.</p>
          ) : (
            <ul className={styles.list}>
              {actions.map((action) => (
                <li key={action.id} className={styles.actionItem}>
                  <div className={styles.actionMain}>
                    <input
                      type="checkbox"
                      className={styles.checkbox}
                      checked={action.status === "completed"}
                      onChange={(e) =>
                        handleStatusChange(
                          action,
                          e.target.checked ? "completed" : "pending"
                        )
                      }
                    />
                    <span
                      className={`${styles.itemText} ${
                        action.status === "completed" ? styles.completed : ""
                      }`}
                    >
                      {action.description}
                    </span>
                    <button
                      className={styles.deleteButton}
                      onClick={() => onDeleteAction(action.id)}
                    >
                      x
                    </button>
                  </div>
                  <div className={styles.actionMeta}>
                    {action.assignee && (
                      <span className={styles.assignee}>@{action.assignee}</span>
                    )}
                    {action.deadline && (
                      <span className={styles.deadline}>
                        Due: {new Date(action.deadline).toLocaleDateString()}
                      </span>
                    )}
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </div>
  );
}
