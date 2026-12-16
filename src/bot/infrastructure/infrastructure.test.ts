import assert from "node:assert/strict";
import test from "node:test";
import { createChatDeps, createDeps, createDigestDeps, createFeedbackDeps } from "./composition";
import { createGroqAgent } from "./groqAgent";
import { createGroqConverser } from "./groqConverser";
import { buildKeyboard, createTelegramSender } from "./telegramApi";
import { createUpstashFeedback } from "./upstashFeedback";
import { createUpstashStore } from "./upstashStore";

const jsonRes = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status });
const groqReply = (content: string) => jsonRes({ choices: [{ message: { content } }] });

test("agente Groq: extrae y valida la acción", async () => {
  const agent = createGroqAgent({ apiKey: "k", model: "m", fetchImpl: async () => groqReply('Claro: {"action":"add_expense","amount":18000,"category":"food","note":"almuerzo"}') });
  assert.deepEqual(await agent("x", "es", "2026-11-07"), { action: "add_expense", amount: 18000, category: "food", note: "almuerzo", date: undefined });
});
test("agente Groq: error HTTP, basura o acción inválida → null", async () => {
  for (const fetchImpl of [async () => jsonRes({}, 500), async () => groqReply("no es json"), async () => groqReply('{"action":"drop_db"}'), async () => { throw new Error("red"); }]) {
    assert.equal(await createGroqAgent({ apiKey: "k", model: "m", fetchImpl: fetchImpl as typeof fetch })("x", "es", "2026-11-07"), null);
  }
});
test("conversador Groq: envía sistema + historial en orden y devuelve el texto", async () => {
  let body: { messages: { role: string; content: string }[] } = { messages: [] };
  const fetchImpl = (async (_u: unknown, init: RequestInit) => { body = JSON.parse(init.body as string); return groqReply("Hola, claro."); }) as typeof fetch;
  const converse = createGroqConverser({ apiKey: "k", model: "m", fetchImpl });
  const out = await converse([{ role: "user", content: "hola" }, { role: "assistant", content: "¡hola!" }, { role: "user", content: "¿qué haces?" }], "es");
  assert.equal(out, "Hola, claro.");
  assert.deepEqual(body.messages.map((m) => m.role), ["system", "user", "assistant", "user"]);
  assert.match(body.messages[0].content, /SOLO estos datos/);
});
test("conversador Groq: el perfil vinculado solo aporta nombre y tono", async () => {
  let body: { messages: { role: string; content: string }[] } = { messages: [] };
  const fetchImpl = (async (_u: unknown, init: RequestInit) => { body = JSON.parse(init.body as string); return groqReply("Hola"); }) as typeof fetch;
  const converse = createGroqConverser({ apiKey: "k", model: "m", fetchImpl });
  await converse([{ role: "user", content: "hola" }], "es", { name: "Camila", tone: "directo" });
  assert.match(body.messages[0].content, /se llama Camila/);
  assert.match(body.messages[0].content, /Tono preferido/);
  assert.doesNotMatch(body.messages[0].content, /gastos de Camila|tareas de Camila/);
});
test("conversador Groq: error HTTP → null", async () => {
  const converse = createGroqConverser({ apiKey: "k", model: "m", fetchImpl: (async () => jsonRes({}, 500)) as typeof fetch });
  assert.equal(await converse([{ role: "user", content: "hola" }], "es"), null);
});
test("Upstash: GET/SET por REST y datos corruptos → vacío", async () => {
  const calls: unknown[] = [];
  let stored: string | null = null;
  const store = createUpstashStore("https://u", "tok", (async (_u: unknown, init: RequestInit) => {
    const cmd = JSON.parse(init.body as string); calls.push(cmd);
    if (cmd[0] === "SET") { stored = cmd[2]; return jsonRes({ result: "OK" }); }
    return jsonRes({ result: stored });
  }) as typeof fetch);
  assert.equal((await store.load(1)).expenses.length, 0);
  await store.save(1, { expenses: [{ id: "a", amount: 1, category: "food", note: "", date: "2026-11-07" }], tasks: [], habits: [], lastUpdate: 3 });
  assert.equal((await store.load(1)).lastUpdate, 3);
  stored = "{corrupto";
  assert.equal((await store.load(1)).lastUpdate, 0);
  assert.deepEqual(calls[0], ["GET", "nexus:user:1"]);
});
test("Telegram: teclado en filas de dos y envío", async () => {
  assert.deepEqual(buildKeyboard(["a", "b", "c"]).keyboard, [[{ text: "a" }, { text: "b" }], [{ text: "c" }]]);
  let body: Record<string, unknown> = {};
  await createTelegramSender("T", (async (_u: unknown, init: RequestInit) => { body = JSON.parse(init.body as string); return jsonRes({ ok: true }); }) as typeof fetch)(9, "hola", ["x"]);
  assert.equal(body.chat_id, 9);
  assert.ok(body.reply_markup);
});
test("Telegram: sendDocument envía multipart con chat_id, nombre y bytes", async () => {
  let url = "";
  let init: RequestInit = {};
  const sender = createTelegramSender("T", (async (u: unknown, i: RequestInit) => {
    url = String(u); init = i; return jsonRes({ ok: true });
  }) as typeof fetch);
  assert.ok(sender.sendDocument);
  const content = new TextEncoder().encode("Fecha;Categoría\r\n");
  await sender.sendDocument!(9, { filename: "nexus-gastos-2026-12.csv", content, mime: "text/csv; charset=utf-8" });
  assert.ok(url.endsWith("/botT/sendDocument"));
  assert.equal(init.method, "POST");
  const form = init.body as FormData;
  assert.ok(form instanceof FormData);
  assert.equal(form.get("chat_id"), "9");
  const file = form.get("document") as File;
  assert.equal(file.name, "nexus-gastos-2026-12.csv");
  assert.equal(file.type, "text/csv; charset=utf-8");
  assert.deepEqual(new Uint8Array(await file.arrayBuffer()), content);
});
test("Telegram: un error al enviar el documento se registra y no lanza", async () => {
  const sender = createTelegramSender("T", (async () => jsonRes({ ok: false }, 500)) as typeof fetch);
  await sender.sendDocument!(9, { filename: "a.pdf", content: new Uint8Array([37, 80, 68, 70]), mime: "application/pdf" });
  const offline = createTelegramSender("T", (async () => { throw new Error("red"); }) as typeof fetch);
  await offline.sendDocument!(9, { filename: "a.pdf", content: new Uint8Array([1]), mime: "application/pdf" });
});
test("feedback anónimo: INCR total y diario + EXPIRE de 90 días", async () => {
  const calls: unknown[] = [];
  const record = createUpstashFeedback("https://u", "tok", (async (_u: unknown, init: RequestInit) => {
    calls.push(JSON.parse(init.body as string)); return jsonRes({ result: 1 });
  }) as typeof fetch, () => "2026-12-16");
  await record("up");
  await record("down");
  assert.deepEqual(calls, [
    ["INCR", "nexus:feedback:up"],
    ["INCR", "nexus:feedback:up:2026-12-16"],
    ["EXPIRE", "nexus:feedback:up:2026-12-16", 90 * 86400],
    ["INCR", "nexus:feedback:down"],
    ["INCR", "nexus:feedback:down:2026-12-16"],
    ["EXPIRE", "nexus:feedback:down:2026-12-16", 90 * 86400],
  ]);
});
test("composición del feedback: limitador 40/10 min y registro solo con Upstash", async () => {
  const empty = createFeedbackDeps({});
  assert.equal(empty.record, null);
  for (let i = 0; i < 40; i++) assert.equal(await empty.limiter.allow("ip-test"), true, `voto ${i + 1}`);
  assert.equal(await empty.limiter.allow("ip-test"), false);
  const full = createFeedbackDeps({ UPSTASH_REDIS_REST_URL: "u", UPSTASH_REDIS_REST_TOKEN: "t" });
  assert.ok(full.record);
});
test("composición: lee el entorno y deja piezas en null si faltan", () => {
  const empty = createDeps({});
  assert.equal(empty.store, null); assert.equal(empty.history, null); assert.equal(empty.links, null); assert.equal(empty.agent, null); assert.equal(empty.isAllowed(1), false);
  const full = createDeps({ UPSTASH_REDIS_REST_URL: "u", UPSTASH_REDIS_REST_TOKEN: "t", GROQ_API_KEY: "g", TELEGRAM_ALLOWED_CHAT_IDS: " 1, 2 " });
  assert.ok(full.store && full.history && full.links && full.agent && full.answerer);
  assert.equal(full.isAllowed(2), true); assert.equal(full.isAllowed(3), false);
});
test("composición del cron: null sin secretos y completo con ellos", () => {
  assert.equal(createDigestDeps({}), null);
  assert.ok(createDigestDeps({ UPSTASH_REDIS_REST_URL: "u", UPSTASH_REDIS_REST_TOKEN: "t", TELEGRAM_BOT_TOKEN: "T" }));
});
test("composición del chat web: sin vínculo no hay almacén de perfil", () => {
  assert.equal(createChatDeps({}).links, null);
  const full = createChatDeps({ UPSTASH_REDIS_REST_URL: "u", UPSTASH_REDIS_REST_TOKEN: "t" });
  assert.ok(full.links && full.users);
});
test("agente Groq: envía el historial y el tono al prompt", async () => {
  let body: { messages: { role: string; content: string }[] } = { messages: [] };
  const fetchImpl = (async (_u: unknown, init: RequestInit) => { body = JSON.parse(init.body as string); return groqReply('{"action":"faq"}'); }) as typeof fetch;
  const agent = createGroqAgent({ apiKey: "k", model: "m", fetchImpl });
  await agent("y eso?", "es", "2026-11-07", [{ role: "assistant", content: "Gasto guardado." }], "directo");
  assert.deepEqual(body.messages.map((m) => m.role), ["system", "assistant", "user"]);
  assert.match(body.messages[0].content, /Tono:.*directa/);
});
