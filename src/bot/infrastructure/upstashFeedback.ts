import { createUpstashCommand } from "../../shared/infrastructure/upstashClient";
import { bogotaToday } from "../domain/dates";

export type FeedbackVote = "up" | "down";
export type FeedbackRecorder = (vote: FeedbackVote) => Promise<void>;

const TTL_SEC = 90 * 86400; // los contadores diarios se limpian solos a los 90 días
const totalKey = (vote: FeedbackVote) => `nexus:feedback:${vote}`;
const dailyKey = (vote: FeedbackVote, day: string) => `nexus:feedback:${vote}:${day}`;

/** Contadores anónimos de 👍/👎 sobre Upstash: total histórico y desglose diario (día de Bogotá). */
export function createUpstashFeedback(
  url: string,
  token: string,
  fetchImpl: typeof fetch = fetch,
  today: () => string = () => bogotaToday(),
): FeedbackRecorder {
  const command = createUpstashCommand(url, token, fetchImpl);

  return async (vote) => {
    const day = today();
    await command(["INCR", totalKey(vote)]);
    await command(["INCR", dailyKey(vote, day)]);
    await command(["EXPIRE", dailyKey(vote, day), TTL_SEC]);
  };
}
