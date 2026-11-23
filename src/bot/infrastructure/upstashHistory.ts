import { BOT_HISTORY_LIMIT, BOT_HISTORY_TTL_SEC } from "../../config/bot";
import type { ChatTurn } from "../../config/chat";
import type { HistoryStore } from "../application/ports";
import { createUpstashCommand } from "../../shared/infrastructure/upstashClient";

const key = (chatId: number) => `nexus:chat:${chatId}`;

/** Memoria corta por chat en Upstash, con caducidad y tope de mensajes. */
export function createUpstashHistory(url: string, token: string, fetchImpl: typeof fetch = fetch): HistoryStore {
  const command = createUpstashCommand(url, token, fetchImpl);

  const read = async (chatId: number): Promise<ChatTurn[]> => {
    const raw = await command(["GET", key(chatId)]);
    if (typeof raw !== "string") return [];
    try {
      const parsed: unknown = JSON.parse(raw);
      if (!Array.isArray(parsed)) return [];
      return parsed
        .filter((t): t is ChatTurn => {
          const o = t as Partial<ChatTurn> | null;
          return !!o && (o.role === "user" || o.role === "assistant") && typeof o.content === "string";
        })
        .slice(-BOT_HISTORY_LIMIT);
    } catch {
      return [];
    }
  };

  return {
    load: read,
    async save(chatId, turns) {
      await command(["SET", key(chatId), JSON.stringify(turns.slice(-BOT_HISTORY_LIMIT))]);
      await command(["EXPIRE", key(chatId), BOT_HISTORY_TTL_SEC]);
    },
    async clear(chatId) {
      await command(["DEL", key(chatId)]);
    },
  };
}
