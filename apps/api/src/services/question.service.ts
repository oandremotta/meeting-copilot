import OpenAI from "openai";
import type { Language, SuggestedQuestion, QuestionCategory } from "@meeting-copilot/shared";
import {
  suggestQuestionsForText,
  generateQuestionId,
  nowIso,
} from "@meeting-copilot/shared";
import { config, isApiKeyConfigured } from "../config.js";

let openai: OpenAI | null = null;

function getOpenAI(): OpenAI {
  if (!openai) {
    openai = new OpenAI({ apiKey: config.openaiApiKey });
  }
  return openai;
}

export async function generateQuestions(
  sessionId: string,
  text: string,
  language: Language
): Promise<SuggestedQuestion[]> {
  if (!isApiKeyConfigured() || config.simulationMode) {
    return generateQuestionsFromTemplates(sessionId, text, language);
  }

  try {
    const client = getOpenAI();

    const systemPrompt =
      language === "pt-BR"
        ? `Você é um assistente de reuniões. Baseado no texto da transcrição, sugira 1-3 perguntas relevantes que podem ajudar a esclarecer pontos, definir ações ou confirmar decisões. Responda em JSON com o formato: [{"question": "pergunta aqui", "category": "clarification|follow-up|decision|action|timeline|responsibility"}]`
        : `You are a meeting assistant. Based on the transcription text, suggest 1-3 relevant questions that can help clarify points, define actions, or confirm decisions. Respond in JSON format: [{"question": "question here", "category": "clarification|follow-up|decision|action|timeline|responsibility"}]`;

    const response = await client.chat.completions.create({
      model: "gpt-4o-mini",
      messages: [
        { role: "system", content: systemPrompt },
        { role: "user", content: text },
      ],
      temperature: 0.7,
      max_tokens: 500,
      response_format: { type: "json_object" },
    });

    const content = response.choices[0]?.message?.content;
    if (!content) {
      return generateQuestionsFromTemplates(sessionId, text, language);
    }

    const parsed = JSON.parse(content);
    const questions = Array.isArray(parsed) ? parsed : parsed.questions || [];

    return questions.map(
      (q: { question: string; category: QuestionCategory }) => ({
        id: generateQuestionId(),
        sessionId,
        question: q.question,
        category: q.category || "clarification",
        createdAt: nowIso(),
      })
    );
  } catch (error) {
    console.error("Question generation error:", error);
    return generateQuestionsFromTemplates(sessionId, text, language);
  }
}

function generateQuestionsFromTemplates(
  sessionId: string,
  text: string,
  language: Language
): SuggestedQuestion[] {
  const suggestions = suggestQuestionsForText(text, language);

  return suggestions.map((s) => ({
    id: generateQuestionId(),
    sessionId,
    question: s.question,
    category: s.category,
    createdAt: nowIso(),
  }));
}
