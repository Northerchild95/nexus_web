import assert from "node:assert/strict";
import test from "node:test";
import { buildDigest } from "./digest";
import { emptyUserData } from "./types";

const now = new Date("2026-11-23T13:30:00Z"); // lunes, 08:30 en Bogotá
const today = "2026-11-23";

test("sin datos relevantes no se envía nada", () => {
  assert.equal(buildDigest(emptyUserData(), "es", "America/Bogota", now), null);
});

test("resumen en español: vencimiento de hoy, gastos y hábitos", () => {
  const d = emptyUserData();
  d.profile = { name: "Camila", locale: "es" };
  d.tasks = [
    { id: "a", title: "pagar internet", due: today, priority: "high", done: false },
    { id: "b", title: "leer", due: "2026-11-27", priority: "low", done: false },
  ];
  d.expenses = [{ id: "e", amount: 18000, category: "food", note: "", date: today }];
  d.habits = [{ habit: "ejercicio", date: today }, { habit: "ejercicio", date: "2026-11-22" }];

  const text = buildDigest(d, "es", "America/Bogota", now)!;
  assert.match(text, /Buenos días, Camila/);
  assert.match(text, /Tareas que vencen hoy/);
  assert.match(text, /pagar internet/);
  assert.doesNotMatch(text, /leer/); // prioriza lo que vence hoy
  assert.match(text, /Gastos de este mes/);
  assert.match(text, /Hábitos \(7 días\): ejercicio: 2 veces/);
});

test("resumen en inglés con tareas sin fecha", () => {
  const d = emptyUserData();
  d.tasks = [{ id: "a", title: "call mom", due: "2026-11-25", priority: "medium", done: false }];
  const text = buildDigest(d, "en", "America/Bogota", now)!;
  assert.match(text, /Good morning/);
  assert.match(text, /Pending tasks:/);
  assert.match(text, /call mom · 2026-11-25/);
  assert.match(text, /Want to mark anything as done\?/);
});

test("el saludo respeta la hora de la zona del usuario", () => {
  const d = emptyUserData();
  d.expenses = [{ id: "e", amount: 1000, category: "other", note: "", date: today }];
  const evening = new Date("2026-11-23T23:30:00Z"); // 18:30 en Bogotá
  assert.match(buildDigest(d, "es", "America/Bogota", evening)!, /Buenas tardes/);
});
