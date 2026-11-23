import { createUpstashCommand } from "../../shared/infrastructure/upstashClient";
import type { DigestClaims, DigestSubscribers } from "../application/ports";

export const DIGEST_SET_KEY = "nexus:digests";
const claimKey = (chatId: number, day: string) => `nexus:digest:${chatId}:${day}`;
const CLAIM_TTL_SEC = 3600;

/** Directorio y marcas de envío del resumen sobre la API REST de Upstash. */
export function createUpstashDigest(url: string, token: string, fetchImpl: typeof fetch = fetch): {
  subscribers: DigestSubscribers;
  claims: DigestClaims;
} {
  const command = createUpstashCommand(url, token, fetchImpl);

  return {
    subscribers: {
      async list() {
        const raw = await command(["SMEMBERS", DIGEST_SET_KEY]);
        if (!Array.isArray(raw)) return [];
        return raw
          .map((v) => Number(v))
          .filter((n) => Number.isSafeInteger(n) && n > 0);
      },
    },
    claims: {
      async claim(chatId, day) {
        // NX evita duplicados si el cron se ejecuta dos veces; EX lo limpia aunque nadie lo suelte.
        const res = await command(["SET", claimKey(chatId, day), "1", "NX", "EX", CLAIM_TTL_SEC]);
        return res === "OK";
      },
      async release(chatId, day) {
        await command(["DEL", claimKey(chatId, day)]);
      },
    },
  };
}
