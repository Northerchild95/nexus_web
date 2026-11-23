import type { BotLocale } from "./knowledge";
import type { Tone } from "./types";

/** Instrucción que se añade al prompt de Groq según el tono elegido por el usuario. */
export const TONE_LABEL: Record<Tone, { es: string; en: string }> = {
  cercano: { es: "cercano", en: "warm" },
  directo: { es: "directo", en: "direct" },
  motivador: { es: "motivador", en: "encouraging" },
};

export const TONE_PROMPT: Record<Tone, { es: string; en: string }> = {
  cercano: {
    es: "Habla de forma cercana y amable, tuteando y con un emoji de vez en cuando.",
    en: "Sound warm and friendly, casual and with the occasional emoji.",
  },
  directo: {
    es: "Habla de forma breve y directa, sin rodeos ni emojis.",
    en: "Be brief and direct, no fluff and no emojis.",
  },
  motivador: {
    es: "Habla con energía y ánimo, celebrando el progreso y animando a seguir.",
    en: "Be upbeat and encouraging, celebrating progress and cheering them on.",
  },
};

/**
 * El tono también se nota sin Groq: añade un cierre breve y coherente a las respuestas fijas.
 * `directo` no añade nada: su distinción es justamente no tener adornos.
 */
export function applyTone(text: string, tone: Tone | undefined, locale: BotLocale): string {
  if (!tone || tone === "directo") return text;
  const suffix =
    tone === "cercano"
      ? locale === "es" ? "\n\n¿Te ayudo con algo más? 😊" : "\n\nAnything else I can help with? 😊"
      : locale === "es" ? "\n\n¡Vas muy bien, sigue así! 💪" : "\n\nYou're doing great, keep it up! 💪";
  return text.endsWith(suffix) ? text : text + suffix;
}

export const toneLine = (tone: Tone | undefined, locale: BotLocale): string => {
  if (!tone) return "";
  const t = TONE_PROMPT[tone];
  return t ? `\nTono: ${t[locale]}` : "";
};
