import { BOT_AI_DAILY_LIMIT } from "../../config/bot";
import { createLimiter } from "../../shared/infrastructure/limiters";
import type { DigestDeps } from "../application/digest";
import type { Agent, Answerer, ChatDeps, Converser, Deps, Sender } from "../application/ports";
import { bogotaToday } from "../domain/dates";
import { createGroqAgent } from "./groqAgent";
import { createGroqAnswerer } from "./groqAnswer";
import { createGroqConverser } from "./groqConverser";
import { createTelegramSender } from "./telegramApi";
import { createUpstashDigest } from "./upstashDigest";
import { createUpstashFeedback, type FeedbackRecorder } from "./upstashFeedback";
import { createUpstashHistory } from "./upstashHistory";
import { createUpstashLink } from "./upstashLink";
import { createUpstashStore } from "./upstashStore";

type Env = Record<string, string | undefined>;

export type FeedbackDeps = { limiter: ReturnType<typeof createLimiter>; record: FeedbackRecorder | null };

/** Único lugar que lee variables de entorno y arma las dependencias reales. */
export function createDeps(env: Env = process.env): Deps {
  const allowed = (env.TELEGRAM_ALLOWED_CHAT_IDS ?? "").split(",").map((s) => s.trim()).filter(Boolean);
  const model = env.GROQ_MODEL ?? "openai/gpt-oss-20b";
  const groq = env.GROQ_API_KEY ? { apiKey: env.GROQ_API_KEY, model } : null;
  const upstash = env.UPSTASH_REDIS_REST_URL && env.UPSTASH_REDIS_REST_TOKEN
    ? { url: env.UPSTASH_REDIS_REST_URL, token: env.UPSTASH_REDIS_REST_TOKEN }
    : null;
  const agent: Agent | null = groq ? createGroqAgent(groq) : null;
  const answerer: Answerer | null = groq ? createGroqAnswerer(groq) : null;
  // Presupuesto compartido: al agotarse se cae a la FAQ, mismo criterio que el chat web.
  const aiBudget = createLimiter(env, { prefix: "bot:ai:", limit: BOT_AI_DAILY_LIMIT, windowSec: 86400 });

  return {
    store: upstash ? createUpstashStore(upstash.url, upstash.token) : null,
    history: upstash ? createUpstashHistory(upstash.url, upstash.token) : null,
    links: upstash ? createUpstashLink(upstash.url, upstash.token) : null,
    agent: agent && (async (...args: Parameters<Agent>) => ((await aiBudget.allow("global")) ? agent(...args) : null)),
    answerer: answerer && (async (...args: Parameters<Answerer>) => ((await aiBudget.allow("global")) ? answerer(...args) : null)),
    isAllowed: (chatId) => allowed.includes(String(chatId)),
    today: () => bogotaToday(),
  };
}

export function createSender(env: Env = process.env): Sender {
  if (!env.TELEGRAM_BOT_TOKEN) throw new Error("Falta TELEGRAM_BOT_TOKEN");
  return createTelegramSender(env.TELEGRAM_BOT_TOKEN);
}

/** Dependencias del cron de resúmenes. null si falta Upstash o el token de Telegram. */
export function createDigestDeps(env: Env = process.env): DigestDeps | null {
  const url = env.UPSTASH_REDIS_REST_URL;
  const token = env.UPSTASH_REDIS_REST_TOKEN;
  if (!url || !token || !env.TELEGRAM_BOT_TOKEN) return null;
  const digest = createUpstashDigest(url, token);
  return {
    users: createUpstashStore(url, token),
    subscribers: digest.subscribers,
    claims: digest.claims,
    sender: createTelegramSender(env.TELEGRAM_BOT_TOKEN),
  };
}

/**
 * Feedback anónimo del chat web: 40 votos por visitante cada 10 min.
 * Sin Upstash `record` es null y la ruta solo registra el voto en el log (sin IP ni PII).
 */
export function createFeedbackDeps(env: Env = process.env): FeedbackDeps {
  const limiter = createLimiter(env, { prefix: "chat:feedback:", limit: 40, windowSec: 600 });
  const { UPSTASH_REDIS_REST_URL: url, UPSTASH_REDIS_REST_TOKEN: token } = env;
  return { limiter, record: url && token ? createUpstashFeedback(url, token) : null };
}

/** Límites del chat web: 20 mensajes por visitante cada 10 min y 600 consultas a la IA al día en total. */
export function createChatDeps(env: Env = process.env): ChatDeps {
  const model = env.GROQ_MODEL ?? "openai/gpt-oss-20b";
  const converser: Converser | null = env.GROQ_API_KEY ? createGroqConverser({ apiKey: env.GROQ_API_KEY, model }) : null;
  const perVisitor = createLimiter(env, { prefix: "chat:ip:", limit: 20, windowSec: 600 });
  const aiBudget = createLimiter(env, { prefix: "chat:ai:", limit: 600, windowSec: 86400 });
  const upstash = env.UPSTASH_REDIS_REST_URL && env.UPSTASH_REDIS_REST_TOKEN
    ? { url: env.UPSTASH_REDIS_REST_URL, token: env.UPSTASH_REDIS_REST_TOKEN }
    : null;

  return {
    limiter: perVisitor,
    // Cada respuesta de IA gasta del presupuesto diario; al agotarse, el chat cae a la FAQ.
    converser: converser && (async (h, l, p) => ((await aiBudget.allow("global")) ? converser(h, l, p) : null)),
    links: upstash ? createUpstashLink(upstash.url, upstash.token) : null,
    users: upstash ? createUpstashStore(upstash.url, upstash.token) : null,
  };
}
