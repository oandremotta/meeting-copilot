import { useApiStatus } from "../hooks";
import styles from "./Header.module.css";

interface HeaderProps {
  sessionActive: boolean;
}

export function Header({ sessionActive }: HeaderProps) {
  const { status } = useApiStatus();

  return (
    <header className={styles.header}>
      <div className={styles.logo}>
        <span className={styles.logoIcon}>M</span>
        <span className={styles.logoText}>Meeting Copilot</span>
      </div>

      <div className={styles.status}>
        <div className={styles.statusItem}>
          <span
            className={`${styles.statusDot} ${
              status.apiOnline ? styles.online : styles.offline
            }`}
          />
          <span>API {status.apiOnline ? "Online" : "Offline"}</span>
        </div>

        {status.apiOnline && (
          <>
            <div className={styles.statusItem}>
              <span
                className={`${styles.statusDot} ${
                  status.whisperAvailable ? styles.online : styles.warning
                }`}
              />
              <span>
                {status.simulationMode ? "Simulation Mode" : "Whisper API"}
              </span>
            </div>

            {sessionActive && (
              <div className={styles.statusItem}>
                <span className={`${styles.statusDot} ${styles.recording}`} />
                <span>Recording</span>
              </div>
            )}
          </>
        )}
      </div>
    </header>
  );
}
