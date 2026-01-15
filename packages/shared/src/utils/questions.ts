import type { QuestionCategory, QuestionTemplate } from "../types/question.js";
import type { Language } from "../types/session.js";

export const QUESTION_TEMPLATES: QuestionTemplate[] = [
  {
    id: "clarify-1",
    category: "clarification",
    templatePtBr: "Você poderia explicar melhor o que quis dizer com '{topic}'?",
    templateEnUs: "Could you clarify what you meant by '{topic}'?",
  },
  {
    id: "clarify-2",
    category: "clarification",
    templatePtBr: "O que exatamente significa '{topic}' nesse contexto?",
    templateEnUs: "What exactly does '{topic}' mean in this context?",
  },
  {
    id: "follow-up-1",
    category: "follow-up",
    templatePtBr: "Como isso se relaciona com o que foi discutido antes sobre '{topic}'?",
    templateEnUs: "How does this relate to what was discussed earlier about '{topic}'?",
  },
  {
    id: "follow-up-2",
    category: "follow-up",
    templatePtBr: "Quais são os próximos passos em relação a '{topic}'?",
    templateEnUs: "What are the next steps regarding '{topic}'?",
  },
  {
    id: "decision-1",
    category: "decision",
    templatePtBr: "Podemos confirmar a decisão sobre '{topic}'?",
    templateEnUs: "Can we confirm the decision about '{topic}'?",
  },
  {
    id: "decision-2",
    category: "decision",
    templatePtBr: "Todos concordam com a abordagem proposta para '{topic}'?",
    templateEnUs: "Does everyone agree with the proposed approach for '{topic}'?",
  },
  {
    id: "action-1",
    category: "action",
    templatePtBr: "Quem ficará responsável por '{topic}'?",
    templateEnUs: "Who will be responsible for '{topic}'?",
  },
  {
    id: "action-2",
    category: "action",
    templatePtBr: "Quais recursos são necessários para '{topic}'?",
    templateEnUs: "What resources are needed for '{topic}'?",
  },
  {
    id: "timeline-1",
    category: "timeline",
    templatePtBr: "Qual é o prazo para '{topic}'?",
    templateEnUs: "What is the deadline for '{topic}'?",
  },
  {
    id: "timeline-2",
    category: "timeline",
    templatePtBr: "Quando podemos esperar uma atualização sobre '{topic}'?",
    templateEnUs: "When can we expect an update on '{topic}'?",
  },
  {
    id: "responsibility-1",
    category: "responsibility",
    templatePtBr: "Quem é o ponto de contato para '{topic}'?",
    templateEnUs: "Who is the point of contact for '{topic}'?",
  },
  {
    id: "responsibility-2",
    category: "responsibility",
    templatePtBr: "Quem tomará a decisão final sobre '{topic}'?",
    templateEnUs: "Who will make the final decision on '{topic}'?",
  },
];

export function generateQuestionFromTemplate(
  template: QuestionTemplate,
  topic: string,
  language: Language
): string {
  const templateText = language === "pt-BR" ? template.templatePtBr : template.templateEnUs;
  return templateText.replace("{topic}", topic);
}

export function getTemplatesByCategory(category: QuestionCategory): QuestionTemplate[] {
  return QUESTION_TEMPLATES.filter((t) => t.category === category);
}

export function extractTopics(text: string): string[] {
  const topics: string[] = [];

  const quotedMatch = text.match(/[""]([^""]+)[""]/g);
  if (quotedMatch) {
    topics.push(...quotedMatch.map((m) => m.replace(/[""]|[""]/g, "")));
  }

  const nounPhrases = text.match(
    /(?:o|a|os|as|the|this|that)\s+([A-Za-záàâãéèêíïóôõöúçÁÀÂÃÉÈÊÍÏÓÔÕÖÚÇ]+(?:\s+[a-záàâãéèêíïóôõöúç]+)?)/gi
  );
  if (nounPhrases) {
    topics.push(
      ...nounPhrases.map((m) =>
        m
          .replace(/^(o|a|os|as|the|this|that)\s+/i, "")
          .trim()
      )
    );
  }

  return [...new Set(topics)].slice(0, 3);
}

export function suggestQuestionsForText(
  text: string,
  language: Language
): Array<{ question: string; category: QuestionCategory }> {
  const topics = extractTopics(text);
  const suggestions: Array<{ question: string; category: QuestionCategory }> = [];

  const categories: QuestionCategory[] = [
    "clarification",
    "follow-up",
    "action",
    "timeline",
  ];

  for (const topic of topics) {
    if (topic.length < 3) continue;

    const category = categories[Math.floor(Math.random() * categories.length)];
    const templates = getTemplatesByCategory(category);

    if (templates.length > 0) {
      const template = templates[Math.floor(Math.random() * templates.length)];
      suggestions.push({
        question: generateQuestionFromTemplate(template, topic, language),
        category,
      });
    }
  }

  return suggestions.slice(0, 3);
}
