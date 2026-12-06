import assert from "node:assert/strict";
import test from "node:test";
import { validateAction } from "./validate";

test("normaliza una acción válida del LLM", () => {
  assert.deepEqual(validateAction({ action: "add_expense", amount: "18000", category: "xyz", note: "almuerzo", date: "2026-11-07" }), {
    action: "add_expense", amount: 18000, category: "other", note: "almuerzo", date: "2026-11-07",
  });
});
test("rechaza montos inválidos y acciones desconocidas", () => {
  for (const bad of [{ action: "add_expense", amount: -5 }, { action: "add_expense", amount: "abc" }, { action: "add_expense", amount: 1e12 }, { action: "drop_db" }, null, "texto", 42]) {
    assert.equal(validateAction(bad), null);
  }
});
test("descarta fechas mal formadas y usa defaults", () => {
  const a = validateAction({ action: "add_task", title: "x", due: "mañana", priority: "urgent" });
  assert.deepEqual(a, { action: "add_task", title: "x", due: undefined, priority: "medium" });
  assert.deepEqual(validateAction({ action: "query_expenses", period: "año" }), { action: "query_expenses", period: "month", category: undefined });
});
test("valida nombre e idioma", () => {
  assert.deepEqual(validateAction({ action: "set_name", name: "  Camila   Pérez  " }), { action: "set_name", name: "Camila Pérez" });
  assert.deepEqual(validateAction({ action: "set_locale", locale: "en" }), { action: "set_locale", locale: "en" });
  assert.equal(validateAction({ action: "set_locale", locale: "fr" }), null);
  assert.equal(validateAction({ action: "set_name", name: "   " }), null);
});
test("valida tono y deshacer", () => {
  assert.deepEqual(validateAction({ action: "set_tone", tone: "motivador" }), { action: "set_tone", tone: "motivador" });
  assert.equal(validateAction({ action: "set_tone", tone: "gruñón" }), null);
  assert.deepEqual(validateAction({ action: "undo" }), { action: "undo" });
});
test("valida el vínculo con Telegram", () => {
  assert.deepEqual(validateAction({ action: "link_start" }), { action: "link_start" });
  assert.deepEqual(validateAction({ action: "unlink_all" }), { action: "unlink_all" });
});
test("valida la guía solicitada", () => {
  assert.deepEqual(validateAction({ action: "guide", key: "focus" }), { action: "guide", key: "focus" });
  assert.equal(validateAction({ action: "guide", key: "imaginaria" }), null);
});
test("valida la acción de precio", () => {
  assert.deepEqual(validateAction({ action: "pricing" }), { action: "pricing" });
});
test("valida la pregunta sobre el perfil", () => {
  assert.deepEqual(validateAction({ action: "my_profile" }), { action: "my_profile" });
});
test("valida resumen y zona horaria", () => {
  assert.deepEqual(validateAction({ action: "set_digest", frequency: "daily" }), { action: "set_digest", frequency: "daily" });
  assert.equal(validateAction({ action: "set_digest", frequency: "hourly" }), null);
  assert.deepEqual(validateAction({ action: "set_timezone", timezone: "America/Bogota" }), { action: "set_timezone", timezone: "America/Bogota" });
  assert.equal(validateAction({ action: "set_timezone", timezone: "Marte/Ciudad" }), null);
});
