import OpenAI from "openai";
import type { Language } from "@meeting-copilot/shared";
import { config, isApiKeyConfigured } from "../config.js";

let openai: OpenAI | null = null;

function getOpenAI(): OpenAI {
  if (!openai) {
    openai = new OpenAI({ apiKey: config.openaiApiKey });
  }
  return openai;
}

export async function translateText(
  text: string,
  sourceLanguage: Language,
  targetLanguage: Language
): Promise<string> {
  if (sourceLanguage === targetLanguage) {
    return text;
  }

  if (!isApiKeyConfigured() || config.simulationMode) {
    return simulateTranslation(text, targetLanguage);
  }

  try {
    const client = getOpenAI();

    const sourceLang = sourceLanguage === "pt-BR" ? "Portuguese" : "English";
    const targetLang = targetLanguage === "pt-BR" ? "Portuguese" : "English";

    const response = await client.chat.completions.create({
      model: "gpt-4o-mini",
      messages: [
        {
          role: "system",
          content: `You are a professional translator. Translate the following text from ${sourceLang} to ${targetLang}. Only output the translation, nothing else.`,
        },
        {
          role: "user",
          content: text,
        },
      ],
      temperature: 0.3,
      max_tokens: 500,
    });

    return response.choices[0]?.message?.content?.trim() || text;
  } catch (error) {
    console.error("Translation error:", error);
    return simulateTranslation(text, targetLanguage);
  }
}

const TRANSLATION_MAP: Record<string, string> = {
  "Podemos avançar com essa proposta.": "We can move forward with this proposal.",
  "O João ficará responsável por essa tarefa.": "John will be responsible for this task.",
  "O prazo para entrega é até sexta-feira.": "The deadline is by Friday.",
  "Decidimos usar a nova abordagem.": "We decided to use the new approach.",
  "Precisamos revisar os requisitos.": "We need to review the requirements.",
  "A reunião de follow-up será amanhã.": "The follow-up meeting will be tomorrow.",
  "We can move forward with this proposal.": "Podemos avançar com essa proposta.",
  "John will be responsible for this task.": "O João ficará responsável por essa tarefa.",
  "The deadline is by Friday.": "O prazo para entrega é até sexta-feira.",
  "We decided to use the new approach.": "Decidimos usar a nova abordagem.",
  "We need to review the requirements.": "Precisamos revisar os requisitos.",
  "The follow-up meeting will be tomorrow.": "A reunião de follow-up será amanhã.",
};

function simulateTranslation(text: string, targetLanguage: Language): string {
  if (TRANSLATION_MAP[text]) {
    return TRANSLATION_MAP[text];
  }

  if (targetLanguage === "pt-BR") {
    return `[PT] ${text}`;
  }
  return `[EN] ${text}`;
}
