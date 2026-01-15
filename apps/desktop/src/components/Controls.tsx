import type { Language, SessionStatus } from "@meeting-copilot/shared";
import styles from "./Controls.module.css";

interface ControlsProps {
  sessionStatus: SessionStatus | null;
  language: Language;
  onLanguageChange: (language: Language) => void;
  onStart: () => void;
  onPause: () => void;
  onResume: () => void;
  onEnd: () => void;
  onExport: (format: "markdown" | "json") => void;
  disabled: boolean;
}

export function Controls({
  sessionStatus,
  language,
  onLanguageChange,
  onStart,
  onPause,
  onResume,
  onEnd,
  onExport,
  disabled,
}: ControlsProps) {
  const isActive = sessionStatus === "active";
  const isPaused = sessionStatus === "paused";
  const isEnded = sessionStatus === "ended";
  const hasSession = sessionStatus !== null;

  return (
    <div className={styles.controls}>
      <div className={styles.languageSelector}>
        <label className={styles.label}>Language</label>
        <select
          className={styles.select}
          value={language}
          onChange={(e) => onLanguageChange(e.target.value as Language)}
          disabled={hasSession && !isEnded}
        >
          <option value="pt-BR">Portugues (BR)</option>
          <option value="en-US">English (US)</option>
        </select>
      </div>

      <div className={styles.buttons}>
        {!hasSession || isEnded ? (
          <button
            className={`${styles.button} ${styles.primary}`}
            onClick={onStart}
            disabled={disabled}
          >
            <span className={styles.icon}>&#9654;</span>
            Start Meeting
          </button>
        ) : (
          <>
            {isActive && (
              <button
                className={`${styles.button} ${styles.warning}`}
                onClick={onPause}
                disabled={disabled}
              >
                <span className={styles.icon}>&#10074;&#10074;</span>
                Pause
              </button>
            )}

            {isPaused && (
              <button
                className={`${styles.button} ${styles.primary}`}
                onClick={onResume}
                disabled={disabled}
              >
                <span className={styles.icon}>&#9654;</span>
                Resume
              </button>
            )}

            <button
              className={`${styles.button} ${styles.danger}`}
              onClick={onEnd}
              disabled={disabled}
            >
              <span className={styles.icon}>&#9632;</span>
              End Meeting
            </button>
          </>
        )}

        {hasSession && (
          <div className={styles.exportGroup}>
            <button
              className={`${styles.button} ${styles.secondary}`}
              onClick={() => onExport("markdown")}
              disabled={disabled}
            >
              Export MD
            </button>
            <button
              className={`${styles.button} ${styles.secondary}`}
              onClick={() => onExport("json")}
              disabled={disabled}
            >
              Export JSON
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
