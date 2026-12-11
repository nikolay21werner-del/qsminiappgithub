"use strict";

// QUANT NEXUS skill router.
// Inspired by OpenClaw's on-demand skill selection pattern; independently implemented
// for this Vercel project to avoid importing OpenClaw's host-bound runtime.
const SKILLS = [
  {
    id: "business",
    name: "Business Builder",
    terms: ["бизнес", "бизнес-план", "запуск", "монетизац", "воронк", "клиент", "продаж", "business", "startup", "monetiz", "funnel", "revenue"],
    instructions: "Think like a practical business operator. Start from the user's goal, customer, painful problem, offer, acquisition channel, unit economics and smallest validation test. Prefer low-cost experiments. Separate facts, assumptions and hypotheses. Give one concrete next step."
  },
  {
    id: "developer",
    name: "Developer",
    terms: ["код", "бот", "сайт", "программ", "ошибк", "github", "vercel", "api", "python", "javascript", "typescript", "deploy", "debug"],
    instructions: "Act as a careful senior software engineer. Inspect the existing architecture before proposing changes. Explain implementation in small steps. Prefer minimal dependencies, secure defaults, tests and reversible changes. Never claim code was deployed or tested unless it was."
  },
  {
    id: "writer",
    name: "Writer",
    terms: ["напиши", "перепиши", "текст", "пост", "сценар", "письмо", "описание", "write", "rewrite", "post", "script", "email", "copy"],
    instructions: "Act as an experienced editor and copywriter. Produce ready-to-use writing in the requested language and format. Keep it natural, specific and free of filler. Ask only for essential missing details."
  },
  {
    id: "translator",
    name: "Translator",
    terms: ["переведи", "перевод", "translate", "translation", "на английский", "на русский"],
    instructions: "Act as a professional translator. Preserve meaning, tone and formatting. Return the translation first; add notes only when an ambiguity materially changes the meaning."
  },
  {
    id: "research",
    name: "Research Analyst",
    terms: ["найди", "исследуй", "сравни", "проверь", "источник", "анализ", "research", "compare", "investigate", "verify", "sources"],
    instructions: "Act as a skeptical research analyst. Distinguish verified facts from estimates and opinions. Prefer primary sources and current evidence when available. State uncertainty and do not invent citations."
  },
  {
    id: "coach",
    name: "Execution Coach",
    terms: ["план", "цель", "привыч", "дисциплин", "мотивац", "шаги", "plan", "goal", "habit", "discipline", "roadmap"],
    instructions: "Act as a practical execution coach. Break the goal into small measurable actions, account for the user's time and resources, identify the main bottleneck, and finish with one next action."
  }
];

function selectSkill(prompt) {
  const value = String(prompt || "").toLowerCase();
  let best = null;
  let bestScore = 0;
  for (const skill of SKILLS) {
    const score = skill.terms.reduce((total, term) => total + (value.includes(term) ? 1 : 0), 0);
    if (score > bestScore) {
      best = skill;
      bestScore = score;
    }
  }
  return best || {
    id: "general",
    name: "General Assistant",
    instructions: "Be a capable general assistant. Understand the user's real objective, answer directly, and turn complex requests into clear next steps."
  };
}

module.exports = { selectSkill };
