import type { UserStore } from "../application/ports";
import { emptyUserData, type UserData } from "../domain/types";
import { createUpstashCommand } from "../../shared/infrastructure/upstashClient";
import { DIGEST_SET_KEY } from "./upstashDigest";

const key = (chatId: number) => `nexus:user:${chatId}`;

/** Almacén sobre la API REST de Upstash (sin dependencias). */
export function createUpstashStore(url: string, token: string, fetchImpl: typeof fetch = fetch): UserStore {
  const command = createUpstashCommand(url, token, fetchImpl);

  return {
    async load(chatId) {
      const raw = await command(["GET", key(chatId)]);
      if (typeof raw !== "string") return emptyUserData();
      try {
        return { ...emptyUserData(), ...JSON.parse(raw) };
      } catch {
        return emptyUserData();
      }
    },
    async save(chatId, data) {
      // Tope de tamaño para no crecer sin límite.
      const capped: UserData = {
        ...data,
        expenses: data.expenses.slice(-2000),
        habits: data.habits.slice(-3000),
        tasks: data.tasks.slice(-500),
        undo: (data.undo ?? []).slice(-10),
      };
      await command(["SET", key(chatId), JSON.stringify(capped)]);
      // El directorio de resúmenes se mantiene solo: el cron no necesita escanear todos los chats.
      await command([capped.profile?.digest && capped.profile.digest !== "off" ? "SADD" : "SREM", DIGEST_SET_KEY, String(chatId)]);
    },
  };
}
