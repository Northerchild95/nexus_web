import assert from "node:assert/strict";
import test from "node:test";
import { applyTone, toneLine } from "./tones";

test("cercano y motivador se notan incluso sin Groq", () => {
  assert.match(applyTone("Gasto guardado.", "cercano", "es"), /¿Te ayudo con algo más\?/);
  assert.match(applyTone("Expense saved.", "motivador", "en"), /keep it up/);
});
test("directo no añade adornos y sin tono no cambia nada", () => {
  assert.equal(applyTone("Tarea guardada.", "directo", "es"), "Tarea guardada.");
  assert.equal(applyTone("Tarea guardada.", undefined, "es"), "Tarea guardada.");
});
test("no duplica el cierre", () => {
  const once = applyTone("Hola", "cercano", "es");
  assert.equal(applyTone(once, "cercano", "es"), once);
});
test("el tono también se inyecta en el prompt de IA", () => {
  assert.match(toneLine("directo", "es"), /breve y directa/);
  assert.equal(toneLine(undefined, "es"), "");
});
