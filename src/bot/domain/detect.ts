import type { BotLocale } from "./knowledge";

const ES = new Set(["que", "como", "cuando", "cuanto", "donde", "hola", "gracias", "tiene", "puedo", "sirve", "para", "tareas", "habitos", "gastos", "precio", "funciones", "foco", "finanzas", "lanzamiento"]);
const EN = new Set(["the", "what", "how", "when", "does", "can", "is", "are", "price", "hello", "thanks", "tasks", "habits", "spending", "features", "focus", "finance", "release"]);
/** Palabras con las que una pregunta suele empezar (español e inglés), para priorizar la FAQ fija. */
const QUESTION_START = /^(?:que|quien|quines|como|cuando|donde|porque|por|para|cuanto|cual|cuales|what|who|whom|whose|which|how|when|where|why|whether|is|are|am|do|does|did|can|could|would|should|will|may|might|shall|have|has|had)(?=$|[^a-z])/i;

const strip = (s: string) => s.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");

/** Idioma por el texto del mensaje; si es ambiguo, usa el idioma de la interfaz que lo llama. */
export function pickLocale(text: string, languageCode?: string): BotLocale {
  const words = strip(text).match(/[a-z]+/g) ?? [];
  const es = words.filter((w) => ES.has(w)).length + (/[¿¡áéíóúñ]/i.test(text) ? 1 : 0);
  const en = words.filter((w) => EN.has(w)).length;
  if (es > en) return "es";
  if (en > es) return "en";
  return languageCode?.startsWith("en") ? "en" : "es";
}

/** ¿El mensaje suena a pregunta? Sirve para priorizar la FAQ fija sobre la IA en respuestas libres. */
export function isQuestion(text: string): boolean {
  const q = text.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9\s'-]/g, " ").trim();
  const first = (q.split(/\s+/)[0] ?? "").toLowerCase();
  return QUESTION_START.test(first);
}
