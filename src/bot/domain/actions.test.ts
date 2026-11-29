import assert from "node:assert/strict";
import test from "node:test";
import { execute, guessCategory } from "./actions";
import type { UserData } from "./types";

const today = "2026-11-07";
const fresh = (): UserData => ({ expenses: [], tasks: [], habits: [], lastUpdate: 0 });

test("guardar gasto cambia los datos y responde en el idioma", () => {
  const d = fresh();
  const es = execute({ action: "add_expense", amount: 18000, category: "food", note: "almuerzo" }, d, "es", today);
  assert.equal(es.changed, true);
  assert.match(es.text, /Gasto guardado/);
  assert.match(execute({ action: "add_expense", amount: 5000, category: "transport", note: "" }, d, "en", today).text, /Expense saved/);
  assert.equal(d.expenses.length, 2);
  assert.equal(d.expenses[0].date, today);
});
test("resumen de gastos respeta el periodo", () => {
  const d = fresh();
  d.expenses = [
    { id: "a", amount: 10000, category: "food", note: "", date: "2026-11-07" },
    { id: "b", amount: 20000, category: "food", note: "", date: "2026-11-02" },
    { id: "c", amount: 40000, category: "other", note: "", date: "2026-10-30" },
  ];
  assert.match(execute({ action: "query_expenses", period: "today" }, d, "es", today).text, /10\.000/);
  assert.match(execute({ action: "query_expenses", period: "month" }, d, "es", today).text, /30\.000/);
  assert.match(execute({ action: "query_expenses", period: "week" }, d, "es", today).text, /30\.000/);
  assert.match(execute({ action: "query_expenses", period: "today", category: "health" }, d, "es", today).text, /No hay gastos/);
});
test("tareas: crear, listar y completar", () => {
  const d = fresh();
  assert.match(execute({ action: "list_tasks" }, d, "es", today).text, /no tienes tareas/i);
  execute({ action: "add_task", title: "pagar internet", priority: "high" }, d, "es", today);
  assert.match(execute({ action: "list_tasks" }, d, "es", today).text, /pagar internet/);
  assert.match(execute({ action: "complete_task", match: "internet" }, d, "es", today).text, /completada/i);
  assert.equal(d.tasks[0].done, true);
  assert.equal(execute({ action: "complete_task", match: "nada" }, d, "es", today).changed, false);
});
test("hábitos: registrar y contar", () => {
  const d = fresh();
  execute({ action: "add_habit", habit: "ejercicio" }, d, "es", today);
  execute({ action: "add_habit", habit: "ejercicio" }, d, "es", today);
  assert.match(execute({ action: "query_habits", period: "week", habit: "ejercicio" }, d, "es", today).text, /ejercicio: 2 veces/);
});
test("clasificación de categorías", () => {
  assert.equal(guessCategory("almuerzo con Ana"), "food");
  assert.equal(guessCategory("uber"), "transport");
  assert.equal(guessCategory("cine"), "leisure");
  assert.equal(guessCategory("farmacia"), "health");
  assert.equal(guessCategory("regalo"), "other");
});
test("perfil: nombre e idioma se guardan", () => {
  const d = fresh();
  assert.equal(execute({ action: "set_name", name: "Camila" }, d, "es", today).changed, true);
  assert.equal(execute({ action: "set_locale", locale: "en" }, d, "es", today).changed, true);
  assert.deepEqual(d.profile, { name: "Camila", locale: "en" });
});
test("la confirmación de gasto usa los datos del mes", () => {
  const d = fresh();
  d.expenses = [
    { id: "a", amount: 10000, category: "food", note: "", date: today },
    { id: "b", amount: 5000, category: "transport", note: "", date: "2026-11-02" },
  ];
  const r = execute({ action: "add_expense", amount: 20000, category: "food", note: "almuerzo" }, d, "es", today);
  assert.match(r.text, /3 gastos este mes/);
  assert.match(r.text, /35\.000/);
  assert.match(r.text, /la mayor parte en comida/);
});
test("el primer gasto no añade la frase extra", () => {
  const d = fresh();
  assert.doesNotMatch(execute({ action: "add_expense", amount: 9000, category: "food", note: "" }, d, "es", today).text, /Ya llevas/);
});
test("tareas y hábitos confirman con contexto", () => {
  const d = fresh();
  execute({ action: "add_task", title: "a", priority: "medium" }, d, "es", today);
  const r = execute({ action: "add_task", title: "b", priority: "medium" }, d, "es", today);
  assert.match(r.text, /2 tareas pendientes/);
  assert.match(execute({ action: "complete_task", match: "a" }, d, "es", today).text, /Te queda 1 pendiente/);
  execute({ action: "add_habit", habit: "ejercicio" }, d, "es", today);
  assert.match(execute({ action: "add_habit", habit: "ejercicio" }, d, "es", today).text, /2 veces en los últimos 7 días/);
});
test("deshacer revierte el último gasto, tarea y hábito", () => {
  const d = fresh();
  execute({ action: "add_expense", amount: 1000, category: "food", note: "" }, d, "es", today);
  assert.equal(d.undo?.length, 1);
  assert.match(execute({ action: "undo" }, d, "es", today).text, /gasto eliminado/i);
  assert.equal(d.expenses.length, 0);
  assert.match(execute({ action: "undo" }, d, "es", today).text, /No hay nada que deshacer/);

  execute({ action: "add_task", title: "x", priority: "medium" }, d, "es", today);
  execute({ action: "undo" }, d, "es", today);
  assert.equal(d.tasks.length, 0);
  execute({ action: "add_habit", habit: "leer" }, d, "es", today);
  execute({ action: "undo" }, d, "es", today);
  assert.equal(d.habits.length, 0);
});
test("deshacer una tarea completada la vuelve a pendiente", () => {
  const d = fresh();
  execute({ action: "add_task", title: "pagar internet", priority: "medium" }, d, "es", today);
  execute({ action: "complete_task", match: "internet" }, d, "es", today);
  assert.equal(d.tasks[0].done, true);
  execute({ action: "undo" }, d, "es", today);
  assert.equal(d.tasks[0].done, false);
});
test("deshacer restaura nombre, idioma y tono", () => {
  const d = fresh();
  d.profile = { name: "Ana", locale: "es", tone: "directo" };
  execute({ action: "set_name", name: "Camila" }, d, "es", today);
  execute({ action: "set_locale", locale: "en" }, d, "es", today);
  execute({ action: "set_tone", tone: "motivador" }, d, "es", today);
  execute({ action: "undo" }, d, "es", today);
  assert.equal(d.profile?.tone, "directo");
  execute({ action: "undo" }, d, "es", today);
  assert.equal(d.profile?.locale, "es");
  execute({ action: "undo" }, d, "es", today);
  assert.equal(d.profile?.name, "Ana");
});
test("el tono se guarda en el perfil", () => {
  const d = fresh();
  assert.match(execute({ action: "set_tone", tone: "cercano" }, d, "es", today).text, /cercano/);
  assert.equal(d.profile?.tone, "cercano");
});
test("la guía devuelve los pasos sin cambiar datos", () => {
  const d = fresh();
  const r = execute({ action: "guide", key: "focus" }, d, "es", today);
  assert.match(r.text, /1\. Eliges una tarea/);
  assert.match(r.text, /temporizador/);
  assert.equal(r.changed, false);
});
test("el precio sale de la configuración compartida", () => {
  const d = fresh();
  const r = execute({ action: "pricing" }, d, "es", today);
  assert.match(r.text, /Planes disponibles/);
  assert.equal(r.changed, false);
});
test("el bot recuerda el nombre y el perfil al preguntarle", () => {
  const d = fresh();
  assert.match(execute({ action: "my_profile" }, d, "es", today).text, /Todavía no sé tu nombre/);
  d.profile = { name: "Camila", locale: "es", tone: "cercano", digest: "daily" };
  const r = execute({ action: "my_profile" }, d, "es", today);
  assert.match(r.text, /Te llamas Camila/);
  assert.match(r.text, /tono cercano/);
  assert.match(r.text, /resumen diario/);
  assert.equal(r.changed, false);
});
test("resumen y zona horaria se guardan y se deshacen", () => {
  const d = fresh();
  execute({ action: "set_digest", frequency: "daily" }, d, "es", today);
  execute({ action: "set_timezone", timezone: "America/Bogota" }, d, "es", today);
  assert.equal(d.profile?.digest, "daily");
  assert.equal(d.profile?.timezone, "America/Bogota");
  execute({ action: "undo" }, d, "es", today);
  assert.equal(d.profile?.timezone, undefined);
  execute({ action: "undo" }, d, "es", today);
  assert.equal(d.profile?.digest, undefined);
});
