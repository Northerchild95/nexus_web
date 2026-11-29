import { pricingSummary } from "../../lib/pricing";
import { KNOWLEDGE, type BotLocale } from "./knowledge";

export const norm = (s: string) =>
  s.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9\s'-]/g, " ");

/** Respuesta con más palabras clave coincidentes y su puntuación, o null. */
export function faqScore(text: string, locale: BotLocale): { answer: string; score: number } | null {
  const q = norm(text);
  let best: { answer: string; score: number } | null = null;
  let top = 0;
  for (const faq of KNOWLEDGE[locale].faqs) {
    const score = faq.keywords.filter((k) => q.includes(norm(k))).length;
    if (score > top) {
      top = score;
      best = { answer: faq.dynamic === "pricing" ? pricingSummary(locale) : faq.answer, score };
    }
  }
  return best;
}

/** Devuelve la respuesta de la FAQ con más palabras clave coincidentes, o null. */
export function matchFaq(text: string, locale: BotLocale): string | null {
  return faqScore(text, locale)?.answer ?? null;
}
