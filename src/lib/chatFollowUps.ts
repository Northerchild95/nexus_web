export const CHAT_TOPICS = ["what", "features", "focus", "tasks", "habits", "finance", "price", "launch", "link"] as const;
export type ChatTopic = (typeof CHAT_TOPICS)[number];

const normalize = (text: string) =>
  text
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "");

/** Pistas por tema (sin tildes y en minúsculas) para adivinar de qué habla la conversación. */
const KEYWORDS: Record<ChatTopic, string[]> = {
  what: ["que es", "de que trata", "para que sirve", "what is", "what's nexus", "whats nexus", "about nexus"],
  features: ["funcion", "caracteristica", "que hace", "que incluye", "features", "what does", "what can", "includes"],
  focus: ["foco", "temporizador", "pomodoro", "concentr", "focus", "timer"],
  tasks: ["tarea", "pendiente", "agenda", "prioridad", "task", "to-do", "todo"],
  habits: ["habito", "racha", "rutina", "habit", "streak", "routine"],
  finance: ["gasto", "finanza", "dinero", "presupuesto", "expense", "spending", "finance", "money", "budget"],
  price: ["precio", "cuesta", "costo", "planes", "plan ", "gratis", "price", "pricing", "cost", "free", "how much"],
  launch: ["lanzamiento", "disponible", "descargar", "descarga", "cuando sale", "cuando estara", "app store", "play store", "ios", "android", "release", "launch", "download", "when will", "available", "salir"],
  link: ["vincular", "vinculacion", "vincula", "enlazar", "link", "telegram", "conectar", "conecta"],
};

/** Devuelve el tema dominante del texto, o null si no se reconoce ninguno. */
export function detectTopic(text: string | undefined | null): ChatTopic | null {
  if (!text) return null;
  const q = normalize(text);
  let best: ChatTopic | null = null;
  let top = 0;
  for (const topic of CHAT_TOPICS) {
    const score = KEYWORDS[topic].reduce((n, k) => (q.includes(k) ? n + 1 : n), 0);
    if (score > top) {
      top = score;
      best = topic;
    }
  }
  return best;
}

/** Elige hasta `max` sugerencias del tema sin repetir la pregunta que se acaba de hacer. */
export function pickFollowUps(
  topic: ChatTopic,
  table: Record<ChatTopic, readonly string[]>,
  asked: string,
  max = 3,
): string[] {
  const seen = new Set<string>([normalize(asked.trim())]);
  const out: string[] = [];
  for (const item of table[topic] ?? []) {
    const key = normalize(item.trim());
    if (!key || seen.has(key)) continue;
    seen.add(key);
    out.push(item);
    if (out.length >= max) break;
  }
  return out;
}
