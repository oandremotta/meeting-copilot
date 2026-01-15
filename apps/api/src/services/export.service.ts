import type { MeetingReport, ExportFormat } from "@meeting-copilot/shared";
import { exportReport, nowIso } from "@meeting-copilot/shared";
import {
  getSession,
  getSegmentsBySession,
  getQuestionsBySession,
  getDecisionsBySession,
  getActionsBySession,
} from "../db/index.js";

export function generateReport(sessionId: string): MeetingReport | null {
  const session = getSession(sessionId);
  if (!session) {
    return null;
  }

  return {
    session,
    transcriptions: getSegmentsBySession(sessionId),
    questions: getQuestionsBySession(sessionId),
    decisions: getDecisionsBySession(sessionId),
    actions: getActionsBySession(sessionId),
    exportedAt: nowIso(),
  };
}

export function exportSession(sessionId: string, format: ExportFormat): string | null {
  const report = generateReport(sessionId);
  if (!report) {
    return null;
  }

  return exportReport(report, format);
}
