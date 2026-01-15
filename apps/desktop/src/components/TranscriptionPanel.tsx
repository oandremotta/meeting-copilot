import { useEffect, useRef } from "react";
import type { TranscriptionSegment } from "@meeting-copilot/shared";
import { formatDuration } from "@meeting-copilot/shared";
import styles from "./TranscriptionPanel.module.css";

interface TranscriptionPanelProps {
  transcriptions: TranscriptionSegment[];
  translations: Map<string, string>;
}

export function TranscriptionPanel({
  transcriptions,
  translations,
}: TranscriptionPanelProps) {
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (containerRef.current) {
      containerRef.current.scrollTop = containerRef.current.scrollHeight;
    }
  }, [transcriptions]);

  return (
    <div className={styles.panel}>
      <div className={styles.header}>
        <h3 className={styles.title}>Transcription</h3>
        <span className={styles.count}>{transcriptions.length} segments</span>
      </div>

      <div className={styles.content} ref={containerRef}>
        {transcriptions.length === 0 ? (
          <div className={styles.empty}>
            <p>No transcriptions yet.</p>
            <p className={styles.hint}>Start a meeting to see live transcription.</p>
          </div>
        ) : (
          transcriptions.map((segment) => (
            <div key={segment.id} className={styles.segment}>
              <div className={styles.time}>
                {formatDuration(segment.startTime)}
              </div>
              <div className={styles.textContainer}>
                <p className={styles.text}>{segment.text}</p>
                {translations.has(segment.id) && (
                  <p className={styles.translation}>
                    {translations.get(segment.id)}
                  </p>
                )}
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
