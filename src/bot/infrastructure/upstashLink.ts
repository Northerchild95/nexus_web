import { createUpstashCommand } from "../../shared/infrastructure/upstashClient";
import type { LinkStore } from "../application/ports";

const codeKey = (code: string) => `nexus:link:${code}`;
const visitorKey = (visitorId: string) => `nexus:visitor:${visitorId}`;
const chatKey = (chatId: number) => `nexus:chatlinks:${chatId}`;
const CODE_TTL_SEC = 600;

/** Códigos de un solo uso y vínculo visitante↔chat. solo lectura de perfil desde la web. */
export function createUpstashLink(url: string, token: string, fetchImpl: typeof fetch = fetch): LinkStore {
  const command = createUpstashCommand(url, token, fetchImpl);
  const asChatId = (raw: unknown): number | null => {
    const n = Number(raw);
    return Number.isSafeInteger(n) && n > 0 ? n : null;
  };

  return {
    async issue(chatId, code) {
      const res = await command(["SET", codeKey(code), String(chatId), "EX", CODE_TTL_SEC, "NX"]);
      return res === "OK";
    },
    async claim(code) {
      const raw = await command(["GET", codeKey(code)]);
      const chatId = asChatId(raw);
      if (chatId) await command(["DEL", codeKey(code)]); // un solo uso
      return chatId;
    },
    async bind(visitorId, chatId) {
      await command(["SET", visitorKey(visitorId), String(chatId)]);
      await command(["SADD", chatKey(chatId), visitorId]);
    },
    async get(visitorId) {
      return asChatId(await command(["GET", visitorKey(visitorId)]));
    },
    async unbind(visitorId) {
      const chatId = asChatId(await command(["GET", visitorKey(visitorId)]));
      await command(["DEL", visitorKey(visitorId)]);
      if (chatId) await command(["SREM", chatKey(chatId), visitorId]);
    },
    async unbindChat(chatId) {
      const members = await command(["SMEMBERS", chatKey(chatId)]);
      if (Array.isArray(members)) {
        for (const m of members) await command(["DEL", visitorKey(String(m))]);
      }
      await command(["DEL", chatKey(chatId)]);
    },
  };
}
