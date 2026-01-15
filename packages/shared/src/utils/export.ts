import type { MeetingReport, ExportFormat } from "../types/export.js";
import { formatDuration, formatTimestamp } from "./time.js";

export function exportToMarkdown(report: MeetingReport): string {
  const lines: string[] = [];

  lines.push(`# Meeting Report: ${report.session.title || "Untitled Meeting"}`);
  lines.push("");
  lines.push(`**Date:** ${formatTimestamp(report.session.createdAt)}`);
  lines.push(`**Language:** ${report.session.language}`);
  lines.push(`**Status:** ${report.session.status}`);
  if (report.session.endedAt) {
    lines.push(`**Ended:** ${formatTimestamp(report.session.endedAt)}`);
  }
  lines.push("");

  lines.push("## Transcription");
  lines.push("");
  if (report.transcriptions.length === 0) {
    lines.push("_No transcriptions recorded._");
  } else {
    for (const segment of report.transcriptions) {
      const time = formatDuration(segment.startTime);
      lines.push(`**[${time}]** ${segment.text}`);
      if (segment.translation) {
        lines.push(`> _Translation:_ ${segment.translation}`);
      }
      lines.push("");
    }
  }
  lines.push("");

  lines.push("## Decisions");
  lines.push("");
  if (report.decisions.length === 0) {
    lines.push("_No decisions recorded._");
  } else {
    for (const decision of report.decisions) {
      lines.push(`- ${decision.description}`);
      if (decision.context) {
        lines.push(`  - _Context:_ ${decision.context}`);
      }
    }
  }
  lines.push("");

  lines.push("## Action Items");
  lines.push("");
  if (report.actions.length === 0) {
    lines.push("_No action items recorded._");
  } else {
    for (const action of report.actions) {
      const status = action.status === "completed" ? "x" : " ";
      let line = `- [${status}] ${action.description}`;
      if (action.assignee) {
        line += ` (@${action.assignee})`;
      }
      if (action.deadline) {
        line += ` - Due: ${formatTimestamp(action.deadline)}`;
      }
      lines.push(line);
    }
  }
  lines.push("");

  lines.push("## Suggested Questions");
  lines.push("");
  if (report.questions.length === 0) {
    lines.push("_No questions suggested._");
  } else {
    for (const question of report.questions) {
      lines.push(`- **[${question.category}]** ${question.question}`);
    }
  }
  lines.push("");

  lines.push("---");
  lines.push(`_Exported at ${formatTimestamp(report.exportedAt)}_`);

  return lines.join("\n");
}

export function exportToJson(report: MeetingReport): string {
  return JSON.stringify(report, null, 2);
}

export function exportReport(report: MeetingReport, format: ExportFormat): string {
  switch (format) {
    case "markdown":
      return exportToMarkdown(report);
    case "json":
      return exportToJson(report);
    default:
      throw new Error(`Unsupported export format: ${format}`);
  }
}
