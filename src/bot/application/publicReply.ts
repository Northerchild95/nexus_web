import type { ChatTurn } from "../../config/chat";
import { matchFaq } from "../domain/faq";
import type { BotLocale } from "../domain/knowledge";
import type { Tone } from "../domain/types";
import type { Answerer } from "./ports";

/** Respuesta pública (sin datos personales): FAQ → IA acotada → texto por defecto. La usan Telegram y el chat web. */
export async function answerPublic(
  text: string,
  locale: BotLocale,
  answerer: Answerer | null,
  fallback: string,
  history?: ChatTurn[],
  tone?: Tone,
): Promise<string> {
  return matchFaq(text, locale) ?? (answerer ? await answerer(text, locale, history, tone) : null) ?? fallback;
}
