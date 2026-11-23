import { createLogger } from "../../lib/logger";
import { todayIn, weekdayIn } from "../domain/dates";
import { buildDigest } from "../domain/digest";
import { DEFAULT_TIMEZONE } from "../domain/types";
import type { DigestClaims, DigestSubscribers, Sender, UserStore } from "./ports";

const log = createLogger("digest");

export type DigestDeps = {
  users: UserStore;
  subscribers: DigestSubscribers;
  claims: DigestClaims;
  sender: Sender;
};
export type DigestReport = { candidates: number; sent: number; skipped: number; failed: number };

/**
 * Envía el resumen a quienes lo activaron. Un fallo por usuario no detiene el lote.
 * La marca de "ya enviado" se libera si el envío falla, para permitir reintentos.
 */
export async function sendDigests(deps: DigestDeps, now: Date = new Date()): Promise<DigestReport> {
  const report: DigestReport = { candidates: 0, sent: 0, skipped: 0, failed: 0 };
  const chats = await deps.subscribers.list();

  for (const chatId of chats) {
    try {
      const data = await deps.users.load(chatId);
      const profile = data.profile;
      const digest = profile?.digest;
      if (!digest || digest === "off") {
        report.skipped++;
        continue;
      }

      const timeZone = profile?.timezone || DEFAULT_TIMEZONE;
      const day = todayIn(timeZone, now);
      if (digest === "weekly" && weekdayIn(timeZone, now) !== "Mon") {
        report.skipped++;
        continue;
      }

      const text = buildDigest(data, profile?.locale ?? "es", timeZone, now);
      if (!text) {
        report.skipped++;
        continue;
      }
      report.candidates++;

      if (!(await deps.claims.claim(chatId, day))) {
        report.skipped++;
        continue;
      }
      try {
        await deps.sender(chatId, text);
        report.sent++;
      } catch (e) {
        await deps.claims.release(chatId, day);
        report.failed++;
      }
    } catch (e) {
      log.error("fallo al preparar el resumen", { chatId, error: e instanceof Error ? e.message : String(e) });
      report.failed++;
    }
  }

  return report;
}
