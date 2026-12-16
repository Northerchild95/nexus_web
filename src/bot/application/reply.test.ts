import assert from "node:assert/strict";
import test from "node:test";
import type { ChatTurn } from "../../config/chat";
import type { Action, UserData } from "../domain/types";
import type { Deps, LinkStore } from "./ports";
import { buildReply } from "./reply";

function fakeStore(opts: { failLoad?: boolean } = {}) {
  let data: UserData = { expenses: [], tasks: [], habits: [], lastUpdate: 0 };
  const state = { saves: 0 };
  return {
    state,
    get data() { return data; },
    store: {
      load: async () => { if (opts.failLoad) throw new Error("redis caído"); return structuredClone(data); },
      save: async (_: number, d: UserData) => { data = structuredClone(d); state.saves++; },
    },
  };
}
function fakeHistory(initial: ChatTurn[] = []) {
  let turns = structuredClone(initial);
  const state = { saves: 0, clears: 0 };
  return {
    state,
    get turns() { return turns; },
    set turns(value: ChatTurn[]) { turns = structuredClone(value); },
    history: {
      load: async () => structuredClone(turns),
      save: async (_: number, t: ChatTurn[]) => { turns = structuredClone(t); state.saves++; },
      clear: async () => { turns = []; state.clears++; },
    },
  };
}

function fakeLinks() {
  const codes = new Map<string, number>();
  const visitors = new Map<string, number>();
  const store: LinkStore = {
    issue: async (chatId, code) => { if (codes.has(code)) return false; codes.set(code, chatId); return true; },
    claim: async (code) => { const chatId = codes.get(code) ?? null; codes.delete(code); return chatId; },
    bind: async (visitorId, chatId) => { visitors.set(visitorId, chatId); },
    get: async (visitorId) => visitors.get(visitorId) ?? null,
    unbind: async (visitorId) => { visitors.delete(visitorId); },
    unbindChat: async (chatId) => { for (const [v, id] of visitors) if (id === chatId) visitors.delete(v); },
  };
  return { codes, visitors, store };
}

const deps = (over: Partial<Deps> = {}): Deps => ({ store: null, history: null, links: null, agent: null, answerer: null, isAllowed: () => false, today: () => "2026-11-07", ...over });
const msg = (text: string, updateId = 1, firstName?: string, locale: "es" | "en" = "es") => ({ text, chatId: 7, updateId, locale, firstName });

test("público: responde con la FAQ", async () => {
  const r = await buildReply(msg("¿cuánto cuesta?"), deps());
  assert.match(r!.text, /precios/);
});
test("/id muestra el estado sin secretos", async () => {
  const f = fakeStore();
  const r = await buildReply(msg("/id"), deps({ store: f.store, isAllowed: () => true }));
  assert.match(r!.text, /chat id: 7/);
  assert.match(r!.text, /autorizado.*sí/);
  assert.match(r!.text, /Upstash configurado: sí/);
  assert.match(r!.text, /Groq configurado: no/);
});
test("autorizado: guarda un gasto con comando fijo", async () => {
  const f = fakeStore();
  const r = await buildReply(msg("gasto 18000 almuerzo", 5), deps({ store: f.store, isAllowed: () => true }));
  assert.match(r!.text, /Gasto guardado/);
  assert.equal(f.data.expenses.length, 1);
  assert.equal(f.data.lastUpdate, 5);
});
test("reintento del mismo update no duplica", async () => {
  const f = fakeStore();
  const d = deps({ store: f.store, isAllowed: () => true });
  await buildReply(msg("gasto 18000 almuerzo", 5), d);
  assert.equal(await buildReply(msg("gasto 18000 almuerzo", 5), d), null);
  assert.equal(f.data.expenses.length, 1);
});
test("no autorizado: nunca escribe en el almacén", async () => {
  const f = fakeStore();
  await buildReply(msg("gasto 18000 almuerzo"), deps({ store: f.store, isAllowed: () => false }));
  assert.equal(f.state.saves, 0);
});
test("texto libre: usa el agente y valida su acción", async () => {
  const f = fakeStore();
  const agent = async (): Promise<Action> => ({ action: "add_expense", amount: 9000, category: "food", note: "cena" });
  const r = await buildReply(msg("anota que cené por nueve mil"), deps({ store: f.store, agent, isAllowed: () => true }));
  assert.match(r!.text, /Gasto guardado/);
  assert.equal(f.data.expenses[0].amount, 9000);
});
test("agente devuelve unsupported", async () => {
  const f = fakeStore();
  const agent = async (): Promise<Action> => ({ action: "unsupported" });
  const r = await buildReply(msg("recuérdame pagar mañana"), deps({ store: f.store, agent, isAllowed: () => true }));
  assert.match(r!.text, /todavía no lo puedo hacer/);
});
test("agente caído: cae a la FAQ o al mensaje por defecto", async () => {
  const f = fakeStore();
  const d = deps({ store: f.store, agent: async () => null, isAllowed: () => true });
  assert.match((await buildReply(msg("qwerty asdf"), d))!.text, /No tengo esa información/);
});
test("los botones del menú no pasan por el agente", async () => {
  const f = fakeStore();
  let calls = 0;
  const agent = async () => { calls++; return null; };
  const r = await buildReply(msg("Finanzas"), deps({ store: f.store, agent, isAllowed: () => true }));
  assert.equal(calls, 0);
  assert.match(r!.text, /finanzas/i);
});
test("si el almacén falla, degrada al modo público sin lanzar", async () => {
  const f = fakeStore({ failLoad: true });
  const r = await buildReply(msg("¿qué es Nexus Life?"), deps({ store: f.store, isAllowed: () => true }));
  assert.match(r!.text, /app móvil/);
});
test("guarda el nombre de Telegram y lo usa al saludar", async () => {
  const f = fakeStore();
  const d = deps({ store: f.store, isAllowed: () => true });
  await buildReply(msg("hola", 1, "Camila"), d);
  assert.equal(f.data.profile?.name, "Camila");
  assert.match((await buildReply(msg("/start", 2), d))!.text, /¡Hola, Camila!/);
});
test("el idioma guardado gana al que se detecta en cada mensaje", async () => {
  const f = fakeStore();
  const d = deps({ store: f.store, isAllowed: () => true });
  await buildReply(msg("idioma inglés", 1), d);
  assert.equal(f.data.profile?.locale, "en");
  assert.match((await buildReply(msg("hola", 2), d))!.text, /I don't have that information/);
});
test("el menú autorizado lleva contadores", async () => {
  const f = fakeStore();
  f.data.tasks = [{ id: "a", title: "x", priority: "medium", done: false }];
  const r = await buildReply(msg("/start"), deps({ store: f.store, isAllowed: () => true }));
  assert.ok(r!.menu.some((l) => /\(1\)/.test(l)));
});
test("la memoria se guarda aunque no cambien los datos", async () => {
  const f = fakeStore();
  const h = fakeHistory();
  await buildReply(msg("¿qué es Nexus Life?"), deps({ store: f.store, history: h.history, isAllowed: () => true }));
  assert.equal(f.data.expenses.length, 0);
  assert.deepEqual(h.turns.map((t) => t.role), ["user", "assistant"]);
});
test("el agente recibe la memoria y el tono guardado", async () => {
  const f = fakeStore();
  f.data.profile = { tone: "directo" };
  const h = fakeHistory([{ role: "user", content: "a" }, { role: "assistant", content: "b" }]);
  let seen: { history?: ChatTurn[]; tone?: string } = {};
  const agent = async (_t: string, _l: string, _d: string, history?: ChatTurn[], tone?: string) => {
    seen = { history, tone };
    return null;
  };
  await buildReply(msg("hola"), deps({ store: f.store, history: h.history, agent, isAllowed: () => true }));
  assert.equal(seen.tone, "directo");
  assert.equal(seen.history?.length, 2);
});
test("/nuevo borra la memoria y no la vuelve a llenar", async () => {
  const f = fakeStore();
  const h = fakeHistory([{ role: "user", content: "a" }, { role: "assistant", content: "b" }]);
  await buildReply(msg("/nuevo"), deps({ store: f.store, history: h.history, isAllowed: () => true }));
  assert.equal(h.state.clears, 1);
  assert.equal(h.turns.length, 0);
  assert.equal(h.state.saves, 0);
});
test("/deshacer revierte el último cambio", async () => {
  const f = fakeStore();
  const d = deps({ store: f.store, isAllowed: () => true });
  await buildReply(msg("gasto 18000 almuerzo", 1), d);
  assert.equal(f.data.expenses.length, 1);
  const r = await buildReply(msg("deshacer", 2), d);
  assert.match(r!.text, /Último gasto eliminado/);
  assert.equal(f.data.expenses.length, 0);
});
test("el tono guardado llega a la respuesta de IA", async () => {
  const f = fakeStore();
  let seenTone: string | undefined;
  const answerer = async (_q: string, _l: string, _h: ChatTurn[] | undefined, tone?: string) => { seenTone = tone; return "Hola"; };
  await buildReply(msg("tono motivador", 1), deps({ store: f.store, isAllowed: () => true }));
  await buildReply(msg("hola", 2), deps({ store: f.store, answerer, isAllowed: () => true }));
  assert.equal(f.data.profile?.tone, "motivador");
  assert.equal(seenTone, "motivador");
});
test("un unsupported del LLM no tapa la FAQ sobre la memoria", async () => {
  const f = fakeStore();
  const agent = async (): Promise<Action> => ({ action: "unsupported" });
  const r = await buildReply(
    msg("hola buen dia, disculpa, recuerda esto, antes de las 24 lo recuerdas?", 1),
    deps({ store: f.store, agent, isAllowed: () => true }),
  );
  assert.match(r!.text, /24 horas/);
  assert.doesNotMatch(r!.text, /todavía no lo puedo hacer/);
});
test("pide una guía y recibe los pasos completos", async () => {
  const f = fakeStore();
  const r = await buildReply(msg("cómo funciona el modo foco"), deps({ store: f.store, isAllowed: () => true }));
  assert.match(r!.text, /1\. Eliges una tarea/);
  assert.match(r!.text, /temporizador/);
  assert.ok(r!.text.length > 300);
});
test("pregunta libre sobre vincular responde con la FAQ sin gastar al agente", async () => {
  const f = fakeStore();
  let calls = 0;
  const agent = async () => { calls++; return null; };
  const r = await buildReply(msg("¿por qué es vincular con telegram?"), deps({ store: f.store, agent, isAllowed: () => true }));
  assert.match(r!.text, /Vincular es opcional/);
  assert.equal(calls, 0);
});
test("pregunta sobre la vinculación guía paso a paso", async () => {
  const f = fakeStore();
  const r = await buildReply(msg("cómo funciona la vinculación"), deps({ store: f.store, isAllowed: () => true }));
  assert.match(r!.text, /1\. En Telegram escribe \/vincular/);
});
test("/precio responde desde la configuración compartida", async () => {
  const f = fakeStore();
  const r = await buildReply(msg("/precio"), deps({ store: f.store, isAllowed: () => true }));
  assert.match(r!.text, /Planes disponibles/);
  assert.match(r!.text, /Gratis/);
});
test("«habla en español» queda guardado aunque el siguiente mensaje parezca inglés", async () => {
  const f = fakeStore();
  const d = deps({ store: f.store, isAllowed: () => true });
  await buildReply(msg("habla en español", 1), d);
  assert.equal(f.data.profile?.locale, "es");
  const r = await buildReply(msg("what is Nexus Life?", 2, undefined, "en"), d);
  assert.match(r!.text, /Nexus Life es una app móvil/);
});
test("el tono cercano se nota en las respuestas fijas, sin Groq", async () => {
  const f = fakeStore();
  const d = deps({ store: f.store, isAllowed: () => true });
  await buildReply(msg("habla más cercano", 1), d);
  const r = await buildReply(msg("¿cuánto cuesta?", 2), d);
  assert.match(r!.text, /¿Te ayudo con algo más\?/);
});
test("pregunta por el nombre se responde desde el perfil", async () => {
  const f = fakeStore();
  f.data.profile = { name: "Jhonatan", locale: "es" };
  const r = await buildReply(msg("¿recuerdas mi nombre?"), deps({ store: f.store, isAllowed: () => true }));
  assert.match(r!.text, /Te llamas Jhonatan/);
});
test("/vincular entrega un código de 6 dígitos", async () => {
  const f = fakeStore();
  const l = fakeLinks();
  const r = await buildReply(msg("/vincular"), deps({ store: f.store, links: l.store, isAllowed: () => true }));
  assert.match(r!.text, /\b\d{6}\b/);
  assert.equal(l.codes.size, 1);
});
test("/desvincular rompe los vínculos de ese chat", async () => {
  const f = fakeStore();
  const l = fakeLinks();
  l.visitors.set("a", 7);
  const r = await buildReply(msg("/desvincular"), deps({ store: f.store, links: l.store, isAllowed: () => true }));
  assert.match(r!.text, /desvinculado/i);
  assert.equal(l.visitors.size, 0);
});
test("sin Upstash, /vincular no promete un código", async () => {
  const f = fakeStore();
  const r = await buildReply(msg("/vincular"), deps({ store: f.store, isAllowed: () => true }));
  assert.match(r!.text, /todavía no lo puedo hacer/);
});
test("/exportar envía CSV y PDF con los gastos del mes", async () => {
  const f = fakeStore();
  f.data.expenses = [
    { id: "a", amount: 18000, category: "food", note: "almuerzo", date: "2026-11-07" },
    { id: "b", amount: 5000, category: "transport", note: "bus", date: "2026-11-02" },
    { id: "c", amount: 99999, category: "other", note: "viejo", date: "2026-10-30" },
  ];
  const r = await buildReply(msg("/exportar"), deps({ store: f.store, isAllowed: () => true }));
  assert.match(r!.text, /2 gastos/);
  assert.match(r!.text, /CSV y PDF/);
  assert.deepEqual(r!.documents?.map((d) => d.filename), ["nexus-gastos-2026-11.csv", "nexus-gastos-2026-11.pdf"]);
  assert.equal(r!.documents![0].mime, "text/csv; charset=utf-8");
  assert.equal(r!.documents![1].mime, "application/pdf");
  const csv = new TextDecoder().decode(r!.documents![0].content);
  assert.ok(csv.includes("2026-11-02;transporte;bus;5000"));
  assert.ok(!csv.includes("viejo"));
});
test("/exportar pdf adjunta solo el PDF y respeta el idioma guardado", async () => {
  const f = fakeStore();
  f.data.profile = { locale: "en" };
  f.data.expenses = [{ id: "a", amount: 18000, category: "food", note: "lunch", date: "2026-11-07" }];
  const r = await buildReply(msg("/exportar pdf"), deps({ store: f.store, isAllowed: () => true }));
  assert.match(r!.text, /Formats: PDF/);
  assert.deepEqual(r!.documents?.map((d) => d.filename), ["nexus-expenses-2026-11.pdf"]);
});
test("/exportar sin gastos no adjunta documentos", async () => {
  const f = fakeStore();
  const r = await buildReply(msg("/exportar"), deps({ store: f.store, isAllowed: () => true }));
  assert.match(r!.text, /No hay gastos este mes/);
  assert.equal(r!.documents, undefined);
});
test("/exportar no está disponible sin autorización", async () => {
  const f = fakeStore();
  f.data.expenses = [{ id: "a", amount: 18000, category: "food", note: "almuerzo", date: "2026-11-07" }];
  const r = await buildReply(msg("/exportar"), deps({ store: f.store, isAllowed: () => false }));
  assert.equal(r!.documents, undefined);
  assert.equal(f.state.saves, 0);
});
test("/resumen diario y /zona actualizan el perfil", async () => {
  const f = fakeStore();
  const d = deps({ store: f.store, isAllowed: () => true });
  await buildReply(msg("resumen diario", 1), d);
  await buildReply(msg("zona America/Bogota", 2), d);
  assert.equal(f.data.profile?.digest, "daily");
  assert.equal(f.data.profile?.timezone, "America/Bogota");
});
