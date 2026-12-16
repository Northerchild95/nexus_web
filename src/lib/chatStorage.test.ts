import assert from "node:assert/strict";
import test from "node:test";
import { chatStorageKey, clearChat, loadChat, saveChat, type PersistedMessage } from "./chatStorage";

function memoryStorage(initial: Record<string, string> = {}) {
  const data = new Map(Object.entries(initial));
  return {
    data,
    getItem: (key: string) => data.get(key) ?? null,
    setItem: (key: string, value: string) => { data.set(key, value); },
    removeItem: (key: string) => { data.delete(key); },
  };
}

const msgs: PersistedMessage[] = [
  { id: 1, role: "user", text: "¿Cuánto cuesta?", at: 1000 },
  { id: 2, role: "bot", text: "Gratis, Pro y Life.", at: 2000 },
];

test("guarda y recupera la conversación por idioma", () => {
  const s = memoryStorage();
  saveChat(s, "es", msgs);
  assert.deepEqual(loadChat(s, "es"), msgs);
  assert.deepEqual(loadChat(s, "en"), []);
  assert.ok(s.data.has(chatStorageKey("es")));
});

test("no guarda errores efímeros y borra la clave si no queda nada", () => {
  const s = memoryStorage();
  saveChat(s, "es", [{ id: 1, role: "user", text: "hola", at: 1 }, { id: 2, role: "bot", text: "fallo", error: true, at: 2 }]);
  assert.deepEqual(loadChat(s, "es"), [{ id: 1, role: "user", text: "hola", at: 1 }]);
  saveChat(s, "es", [{ id: 2, role: "bot", text: "fallo", error: true, at: 2 }]);
  assert.equal(loadChat(s, "es").length, 0);
  assert.equal(s.data.has(chatStorageKey("es")), false);
});

test("tolera JSON roto, entradas inválidas y almacenamiento bloqueado", () => {
  const broken = memoryStorage({ [chatStorageKey("es")]: "{no es json" });
  assert.deepEqual(loadChat(broken, "es"), []);

  const mixed = memoryStorage({
    [chatStorageKey("es")]: JSON.stringify([
      null,
      { role: "system", text: "x", at: 1 },
      { id: 9, role: "user", text: "   ", at: 1 },
      { id: 9, role: "user", text: "válido", at: 5 },
      { id: 9, role: "bot", text: "respuesta", at: "mal" },
    ]),
  });
  assert.deepEqual(loadChat(mixed, "es"), [
    { id: 1, role: "user", text: "válido", at: 5 },
    { id: 2, role: "bot", text: "respuesta", at: 0 },
  ]);

  const throwing = {
    getItem: () => { throw new Error("bloqueado"); },
    setItem: () => { throw new Error("cuota"); },
    removeItem: () => { throw new Error("bloqueado"); },
  };
  assert.deepEqual(loadChat(throwing, "es"), []);
  assert.doesNotThrow(() => saveChat(throwing, "es", msgs));
  assert.doesNotThrow(() => clearChat(throwing, "es"));
  assert.deepEqual(loadChat(null, "es"), []);
});

test("acota la conversación guardada a los últimos 50 mensajes y limpia al reiniciar", () => {
  const s = memoryStorage();
  const many: PersistedMessage[] = Array.from({ length: 70 }, (_, i) => ({
    id: i + 1, role: i % 2 ? "bot" : "user", text: `m${i}`, at: i + 1,
  }));
  saveChat(s, "en", many);
  const loaded = loadChat(s, "en");
  assert.equal(loaded.length, 50);
  assert.equal(loaded[0].text, "m20");
  assert.equal(loaded[0].id, 1);
  assert.equal(loaded[49].text, "m69");
  clearChat(s, "en");
  assert.deepEqual(loadChat(s, "en"), []);
});
