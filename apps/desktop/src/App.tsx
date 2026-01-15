import { useState, useCallback, useMemo, useRef, useEffect } from "react";
import type { Language } from "@meeting-copilot/shared";
import {
  Header,
  Controls,
  TranscriptionPanel,
  QuestionsPanel,
  ActionsPanel,
} from "./components";
import {
  useApiStatus,
  useWebSocket,
  useAudioCapture,
  useSession,
} from "./hooks";
import styles from "./App.module.css";

export default function App() {
  const [language, setLanguage] = useState<Language>("pt-BR");
  const { status: apiStatus } = useApiStatus();

  const {
    currentSession,
    transcriptions,
    translations,
    questions,
    decisions,
    actions,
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
  } = useSession();

  const wsHandlers = useMemo(
    () => ({
      onTranscription: (payload: { segment: Parameters<typeof addTranscription>[0] }) => {
        addTranscription(payload.segment);
      },
      onTranslation: (payload: { segmentId: string; translatedText: string }) => {
        addTranslation(payload.segmentId, payload.translatedText);
      },
      onQuestion: (payload: { question: Parameters<typeof addQuestion>[0] }) => {
        addQuestion(payload.question);
      },
      onDetection: (payload: {
        decision?: Parameters<typeof addDecision>[0];
        action?: Parameters<typeof addAction>[0];
      }) => {
        if (payload.decision) {
          addDecision(payload.decision);
        }
        if (payload.action) {
          addAction(payload.action);
        }
      },
      onError: (payload: { code: string; message: string }) => {
        console.error("WebSocket error:", payload.code, payload.message);
      },
    }),
    [addTranscription, addTranslation, addQuestion, addDecision, addAction]
  );

  const {
    isConnected,
    connect,
    disconnect,
    startSession: wsStartSession,
    pauseSession: wsPauseSession,
    resumeSession: wsResumeSession,
    endSession: wsEndSession,
    sendAudioChunk,
  } = useWebSocket(wsHandlers);

  // Use a ref to track session ID to avoid stale closure in audio callback
  const sessionIdRef = useRef<string | null>(null);

  useEffect(() => {
    sessionIdRef.current = currentSession?.id ?? null;
  }, [currentSession]);

  const handleAudioChunk = useCallback(
    (base64Data: string, sampleRate: number, channels: number) => {
      const sessionId = sessionIdRef.current;
      if (sessionId) {
        console.log("Sending audio chunk to session:", sessionId, "size:", base64Data.length);
        sendAudioChunk(sessionId, base64Data, sampleRate, channels);
      } else {
        console.warn("No session ID available, dropping audio chunk");
      }
    },
    [sendAudioChunk]
  );

  const { isCapturing, startCapture, stopCapture } = useAudioCapture({
    onAudioChunk: handleAudioChunk,
  });

  const handleStart = useCallback(async () => {
    try {
      const session = await createSession(language);
      if (session) {
        // Set ref immediately so audio chunks can be sent
        sessionIdRef.current = session.id;
        console.log("Session created:", session.id);
        connect();
        setTimeout(async () => {
          try {
            wsStartSession(session.id, language);
            await startCapture();
          } catch (err) {
            console.error("Error starting capture:", err);
          }
        }, 500);
      }
    } catch (err) {
      console.error("Error in handleStart:", err);
    }
  }, [language, createSession, connect, wsStartSession, startCapture]);

  const handlePause = useCallback(() => {
    if (currentSession) {
      stopCapture();
      wsPauseSession(currentSession.id);
      updateSessionStatus("paused");
    }
  }, [currentSession, stopCapture, wsPauseSession, updateSessionStatus]);

  const handleResume = useCallback(() => {
    if (currentSession) {
      wsResumeSession(currentSession.id);
      startCapture();
      updateSessionStatus("active");
    }
  }, [currentSession, wsResumeSession, startCapture, updateSessionStatus]);

  const handleEnd = useCallback(() => {
    if (currentSession) {
      stopCapture();
      wsEndSession(currentSession.id);
      updateSessionStatus("ended");
      disconnect();
    }
  }, [currentSession, stopCapture, wsEndSession, updateSessionStatus, disconnect]);

  const handleExport = useCallback(
    async (format: "markdown" | "json") => {
      const content = await exportSession(format);
      if (content) {
        const blob = new Blob([content], {
          type: format === "json" ? "application/json" : "text/markdown",
        });
        const url = URL.createObjectURL(blob);
        const a = document.createElement("a");
        a.href = url;
        a.download = `meeting-report.${format === "json" ? "json" : "md"}`;
        a.click();
        URL.revokeObjectURL(url);
      }
    },
    [exportSession]
  );

  const isDisabled = !apiStatus.apiOnline;

  return (
    <div className={styles.app} style={{ minHeight: '100vh', backgroundColor: '#0f0f0f', color: '#f0f0f0' }}>
      <Header sessionActive={isCapturing} />

      <Controls
        sessionStatus={currentSession?.status || null}
        language={language}
        onLanguageChange={setLanguage}
        onStart={handleStart}
        onPause={handlePause}
        onResume={handleResume}
        onEnd={handleEnd}
        onExport={handleExport}
        disabled={isDisabled}
      />

      <main className={styles.main}>
        <div className={styles.leftColumn}>
          <TranscriptionPanel
            transcriptions={transcriptions}
            translations={translations}
          />
        </div>

        <div className={styles.rightColumn}>
          <div className={styles.topRight}>
            <QuestionsPanel questions={questions} />
          </div>
          <div className={styles.bottomRight}>
            <ActionsPanel
              decisions={decisions}
              actions={actions}
              onUpdateDecision={updateDecisionText}
              onDeleteDecision={deleteDecision}
              onUpdateAction={updateAction}
              onDeleteAction={deleteAction}
            />
          </div>
        </div>
      </main>
    </div>
  );
}
