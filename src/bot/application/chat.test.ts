import assert from "node:assert/strict";
import test from "node:test";
import { CHAT_MAX_ASSISTANT_LENGTH, CHAT_MAX_LENGTH, CHAT_MAX_TURNS, type ChatTurn } from "../../config/chat";
import { handleChat, parseTurns } from "./chat";
import type { ChatDeps, Converser, LinkStore, UserStore } from "./ports";
import { emptyUserData } from "../domain/types";

const allow = { allow: async () => true };
const deny = { allow: async () => false };
const user = (content: string): ChatTurn => ({ role: "user", content });
const bot = (content: string): ChatTurn => ({ role: "assistant", content });
const input = (messages: unknown, locale: unknown = "es") => ({ messages, locale, ip: "1.1.1.1" });
const deps = (over: Partial<ChatDeps> = {}): ChatDeps => ({ converser: null, limiter: allow, links: null, users: null, ...over });
const reply = (r: unknown) => (r as { reply: string }).reply;

test("parseTurns: valida roles, textos y que termine en el usuario", () => {
  assert.equal(parseTurns("hola"), null);
  assert.equal(parseTurns([]), null);
  assert.equal(parseTurns([{ role: "system", content: "x" }]), null);
  assert.equal(parseTurns([{ role: "user", content: 5 }]), null);
  assert.equal(parseTurns([user("   ")]), null);
  assert.equal(parseTurns([user("x".repeat(CHAT_MAX_LENGTH + 1))]), null);
  assert.equal(parseTurns([user("hola"), bot("¿en qué te ayudo?")]), null); // debe terminar en usuario
  assert.equal(parseTurns(Array.from({ length: CHAT_MAX_TURNS * 2 + 1 }, () => user("a"))), null);
});
test("parseTurns: acepta respuestas largas del asistente (regresión del chat de 2 mensajes)", () => {
  const long = "a".repeat(CHAT_MAX_LENGTH + 100); // más que el límite del usuario
  assert.ok(parseTurns([user("hola"), bot(long), user("¿y ahora?")]));
  assert.equal(parseTurns([user("hola"), bot("a".repeat(CHAT_MAX_ASSISTANT_LENGTH + 1)), user("¿y ahora?")]), null);
});
test("conversación real de varios turnos con respuesta larga llega a la IA", async () => {
  let received: ChatTurn[] = [];
  const history = [user("soy nuevo, ¿qué es Nexus Life?"), bot("Nexus Life es una app móvil ".repeat(20)), user("¿cómo creo una tarea?")];
  const r = await handleChat(input(history), deps({ converser: async (h) => { received = h; return "ok"; } }));
  assert.equal(reply(r), "ok");
  assert.equal(received.length, 3);
});
test("parseTurns: recorta al contexto más reciente", () => {
  const long: ChatTurn[] = [];
  for (let i = 0; i < CHAT_MAX_TURNS - 1; i++) long.push(user(`u${i}`), bot(`b${i}`)); // 14 mensajes + el último = 15 (≤ 16)
  long.push(user("último"));
  const turns = parseTurns(long)!;
  assert.equal(turns.length, CHAT_MAX_TURNS);
  assert.equal(turns[turns.length - 1].content, "último");
});
test("mensaje inválido no gasta cupo", async () => {
  let used = 0;
  const limiter = { allow: async () => { used++; return true; } };
  assert.deepEqual(await handleChat(input(undefined), deps({ limiter })), { status: "invalid" });
  assert.equal(used, 0);
});
test("si el visitante excede el límite, no se llama a la IA", async () => {
  let calls = 0;
  const converser: Converser = async () => { calls++; return "x"; };
  assert.deepEqual(await handleChat(input([user("hola")]), deps({ limiter: deny, converser })), { status: "rate_limited" });
  assert.equal(calls, 0);
});
test("conversa con contexto: la IA recibe todo el historial", async () => {
  let received: ChatTurn[] = [];
  const converser: Converser = async (h) => { received = h; return "Respuesta con contexto"; };
  const history = [user("¿qué es Nexus?"), bot("Una app..."), user("¿y eso cuánto cuesta?")];
  const r = await handleChat(input(history), deps({ converser }));
  assert.equal(reply(r), "Respuesta con contexto");
  assert.deepEqual(received, history);
});
test("los botones sugeridos usan la respuesta fija y no gastan IA", async () => {
  let calls = 0;
  const converser: Converser = async () => { calls++; return "ia"; };
  const r = await handleChat(input([user("Precio")]), deps({ converser }));
  assert.match(reply(r), /precios/);
  assert.equal(calls, 0);
});
test("si la IA falla o no existe, cae a la FAQ y luego al texto por defecto", async () => {
  assert.match(reply(await handleChat(input([user("¿cuánto cuesta?")]), deps({ converser: async () => null }))), /Planes disponibles/);
  assert.match(reply(await handleChat(input([user("xyzzy qwerty")]), deps())), /sugerencia/);
});
test("detecta el idioma del último mensaje", async () => {
  assert.match(reply(await handleChat(input([user("what's the price")], "es"), deps())), /Available plans/);
  assert.match(reply(await handleChat(input([user("xyzzy qwerty")], "en"), deps())), /suggestion/);
});
test("preguntas sobre vincular en el chat web caen a la FAQ", async () => {
  const r = await handleChat(input([user("¿por qué es vincular con telegram?")]), deps({ converser: async () => null }));
  assert.match(reply(r), /Vincular es opcional/);
});
test("el vínculo aporta solo nombre, idioma y tono al conversador", async () => {
  let seen: unknown;
  const converser: Converser = async (_h, _l, profile) => { seen = profile; return "Hola"; };
  const links = {
    issue: async () => true, claim: async () => 7, bind: async () => {}, get: async () => 7,
    unbind: async () => {}, unbindChat: async () => {},
  } satisfies LinkStore;
  const users = {
    load: async () => ({ ...emptyUserData(), profile: { name: "Camila", tone: "cercano" as const, locale: "es" as const } }),
    save: async () => {},
  } satisfies UserStore;

  await handleChat({ ...input([user("hola")]), visitorId: "visitante" }, deps({ converser, links, users }));
  assert.deepEqual(seen, { name: "Camila", tone: "cercano", locale: "es" });

  seen = undefined;
  await handleChat(input([user("hola")]), deps({ converser }));
  assert.equal(seen, undefined); // sin vínculo, el chat web sigue anónimo
});
