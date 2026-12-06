import { pricingSummary } from "../../lib/pricing";
import { KNOWLEDGE, type BotLocale } from "./knowledge";

export const norm = (s: string) =>
  s.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9\s'-]/g, " ");

/** Respuesta con más palabras clave coincidentes y su puntuación, o null. */
export function faqScore(text: string, locale: BotLocale): { answer: string; score: number } | null {
  const q = norm(text);
  let best: { answer: string; score: number; strength: number } | null = null;
  for (const faq of KNOWLEDGE[locale].faqs) {
    const matched = faq.keywords.filter((k) => q.includes(norm(k)));
    if (matched.length === 0) continue;
    const score = matched.length;
    // En empate de palabras coincididas, gana la respuesta con la keyword más específica (p. ej. «vincular» > «que es»).
    const strength = Math.max(...matched.map((k) => norm(k).length));
    if (!best || score > best.score || (score === best.score && strength > best.strength)) {
      best = { answer: faq.dynamic === "pricing" ? pricingSummary(locale) : faq.answer, score, strength };
    }
  }
  return best ? { answer: best.answer, score: best.score } : null;
}

/** Devuelve la respuesta de la FAQ con más palabras clave coincidentes, o null. */
export function matchFaq(text: string, locale: BotLocale): string | null {
  return faqScore(text, locale)?.answer ?? null;
}
