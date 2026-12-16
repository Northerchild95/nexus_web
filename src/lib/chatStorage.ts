import { CHAT_MAX_ASSISTANT_LENGTH } from "../config/chat";

/** Mensaje tal como se guarda en el navegador: sin errores efímeros y con hora. */
export type PersistedMessage = { id: number; role: "user" | "bot"; text: string; at: number };

type StorageLike = Pick<Storage, "getItem" | "setItem" | "removeItem">;

const KEY = "nexus-chat-v1";
const MAX_MESSAGES = 50; // suficiente para releer una conversación sin llenar la cuota

/** Clave por idioma: si cambias de idioma no se mezclan conversaciones. */
export const chatStorageKey = (locale: string) => `${KEY}:${locale === "en" ? "en" : "es"}`;

function safeRead(storage: StorageLike | null | undefined, key: string): string | null {
  if (!storage) return null;
  try {
    return storage.getItem(key);
  } catch {
    return null; // almacenamiento bloqueado (modo privado estricto, iframes...)
  }
}

/** Carga la conversación guardada del idioma. Descarta entradas corruptas, errores y excesos. */
export function loadChat(storage: StorageLike | null | undefined, locale: string): PersistedMessage[] {
  const raw = safeRead(storage, chatStorageKey(locale));
  if (!raw) return [];
  let data: unknown;
  try {
    data = JSON.parse(raw);
  } catch {
    return [];
  }
  if (!Array.isArray(data)) return [];

  const out: { role: "user" | "bot"; text: string; at: number }[] = [];
  for (const item of data) {
    if (!item || typeof item !== "object") continue;
    const { role, text, at } = item as Record<string, unknown>;
    if (role !== "user" && role !== "bot") continue;
    if (typeof text !== "string" || !text.trim()) continue;
    const time = typeof at === "number" && Number.isFinite(at) && at > 0 ? at : 0;
    out.push({ role, text: text.slice(0, CHAT_MAX_ASSISTANT_LENGTH), at: time });
  }
  // Los ids se reasignan al cargar: así nunca chocan aunque el guardado estuviera editado a mano.
  return out.slice(-MAX_MESSAGES).map((m, index) => ({ ...m, id: index + 1 }));
}

/** Guarda solo los mensajes válidos (nunca los de error). Si no queda nada, borra la clave. */
export function saveChat(
  storage: StorageLike | null | undefined,
  locale: string,
  messages: readonly (PersistedMessage & { error?: boolean })[],
): void {
  if (!storage) return;
  const key = chatStorageKey(locale);
  try {
    const clean = messages
      .filter((m) => !m.error && (m.role === "user" || m.role === "bot") && m.text.trim())
      .slice(-MAX_MESSAGES)
      .map(({ id, role, text, at }) => ({ id, role, text: text.slice(0, CHAT_MAX_ASSISTANT_LENGTH), at }));
    if (!clean.length) {
      storage.removeItem(key);
      return;
    }
    storage.setItem(key, JSON.stringify(clean));
  } catch {
    // Cuota llena o almacenamiento bloqueado: la conversación sigue viva en memoria.
  }
}

export function clearChat(storage: StorageLike | null | undefined, locale: string): void {
  if (!storage) return;
  try {
    storage.removeItem(chatStorageKey(locale));
  } catch {
    // nada que limpiar si el navegador no deja usar el almacenamiento
  }
}
