import assert from "node:assert/strict";
import test from "node:test";
import { KNOWLEDGE } from "./knowledge";
import { buildMenu } from "./menu";
import { emptyUserData } from "./types";

const today = "2026-11-07";

test("sin datos, el menú conserva las etiquetas base", () => {
  assert.deepEqual(buildMenu(KNOWLEDGE.es, emptyUserData(), today), KNOWLEDGE.es.menuPersonal);
});
test("con datos, muestra contadores de tareas y gastos del mes", () => {
  const d = emptyUserData();
  d.tasks = [
    { id: "a", title: "x", priority: "medium", done: false },
    { id: "b", title: "y", priority: "medium", done: true },
  ];
  d.expenses = [{ id: "e", amount: 1000, category: "food", note: "", date: today }];
  const menu = buildMenu(KNOWLEDGE.es, d, today);
  assert.equal(menu[0], "Mis tareas (1)");
  assert.equal(menu[1], "Mis gastos (1)");
  assert.deepEqual(menu.slice(2), KNOWLEDGE.es.menuPersonal.slice(2));
});
