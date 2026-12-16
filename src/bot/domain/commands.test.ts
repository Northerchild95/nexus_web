import assert from "node:assert/strict";
import test from "node:test";
import { parseCommand } from "./commands";

test("gasto con monto simple", () => {
  assert.deepEqual(parseCommand("gasto 18000 almuerzo"), { action: "add_expense", amount: 18000, category: "food", note: "almuerzo" });
});
test("entiende '18 mil', '18k' y separador de miles", () => {
  assert.equal((parseCommand("gasté 18 mil en almuerzo") as { amount: number }).amount, 18000);
  assert.equal((parseCommand("gasté 18k en taxi") as { amount: number }).amount, 18000);
  assert.equal((parseCommand("gasto 5.500 taxi") as { amount: number }).amount, 5500);
});
test("monto inválido no es comando", () => {
  assert.equal(parseCommand("gasto abc"), null);
});
test("tareas, hábitos y consultas", () => {
  assert.deepEqual(parseCommand("tarea pagar internet"), { action: "add_task", title: "pagar internet", priority: "medium" });
  assert.deepEqual(parseCommand("habito ejercicio"), { action: "add_habit", habit: "ejercicio" });
  assert.deepEqual(parseCommand("hecho internet"), { action: "complete_task", match: "internet" });
  for (const t of ["mis tareas", "My tasks", "/tareas"]) assert.deepEqual(parseCommand(t), { action: "list_tasks" });
  for (const t of ["mis gastos", "My expenses"]) assert.deepEqual(parseCommand(t), { action: "query_expenses", period: "month" });
});
test("texto normal no es comando", () => {
  assert.equal(parseCommand("hola, ¿qué es Nexus?"), null);
});
test("nombre e idioma", () => {
  assert.deepEqual(parseCommand("llámame Camila"), { action: "set_name", name: "Camila" });
  assert.deepEqual(parseCommand("/nombre Ana"), { action: "set_name", name: "Ana" });
  assert.deepEqual(parseCommand("idioma inglés"), { action: "set_locale", locale: "en" });
  assert.deepEqual(parseCommand("/language es"), { action: "set_locale", locale: "es" });
});
test("los botones con contador siguen siendo comandos", () => {
  assert.deepEqual(parseCommand("Mis tareas (3)"), { action: "list_tasks" });
  assert.deepEqual(parseCommand("Mis gastos (12)"), { action: "query_expenses", period: "month" });
});
test("deshacer y tono", () => {
  assert.deepEqual(parseCommand("deshacer"), { action: "undo" });
  assert.deepEqual(parseCommand("/undo"), { action: "undo" });
  assert.deepEqual(parseCommand("tono directo"), { action: "set_tone", tone: "directo" });
  assert.deepEqual(parseCommand("/tono warm"), { action: "set_tone", tone: "cercano" });
});
test("vínculo con Telegram", () => {
  assert.deepEqual(parseCommand("/vincular"), { action: "link_start" });
  assert.deepEqual(parseCommand("link"), { action: "link_start" });
  assert.deepEqual(parseCommand("/desvincular"), { action: "unlink_all" });
  assert.deepEqual(parseCommand("unlink"), { action: "unlink_all" });
});
test("guías paso a paso", () => {
  assert.deepEqual(parseCommand("cómo funciona el modo foco"), { action: "guide", key: "focus" });
  assert.deepEqual(parseCommand("más sobre gastos"), { action: "guide", key: "finance" });
  assert.deepEqual(parseCommand("detalles de hábitos"), { action: "guide", key: "habits" });
  assert.deepEqual(parseCommand("guía de tareas"), { action: "guide", key: "tasks" });
  assert.deepEqual(parseCommand("explica el resumen"), { action: "guide", key: "digest" });
  assert.deepEqual(parseCommand("cómo funciona la vinculación"), { action: "guide", key: "link" });
});
test("precio y planes", () => {
  assert.deepEqual(parseCommand("precio"), { action: "pricing" });
  assert.deepEqual(parseCommand("/planes"), { action: "pricing" });
  assert.deepEqual(parseCommand("¿cuánto cuesta?"), { action: "pricing" });
  assert.deepEqual(parseCommand("how much does it cost?"), { action: "pricing" });
  assert.equal(parseCommand("how much llevo en comida"), null); // no es precio
});
test("resumen y zona horaria", () => {
  assert.deepEqual(parseCommand("resumen diario"), { action: "set_digest", frequency: "daily" });
  assert.deepEqual(parseCommand("/resumen semanal"), { action: "set_digest", frequency: "weekly" });
  assert.deepEqual(parseCommand("resumen off"), { action: "set_digest", frequency: "off" });
  assert.deepEqual(parseCommand("zona America/Bogota"), { action: "set_timezone", timezone: "America/Bogota" });
});
test("exportar gastos: formatos, alias y variantes en ambos idiomas", () => {
  assert.deepEqual(parseCommand("/exportar"), { action: "export_expenses", format: "all" });
  assert.deepEqual(parseCommand("/export"), { action: "export_expenses", format: "all" });
  assert.deepEqual(parseCommand("/exportar csv"), { action: "export_expenses", format: "csv" });
  assert.deepEqual(parseCommand("exportar gastos en pdf"), { action: "export_expenses", format: "pdf" });
  assert.deepEqual(parseCommand("export expenses as excel"), { action: "export_expenses", format: "csv" });
  assert.deepEqual(parseCommand("/exportar@nexus_bot pdf"), { action: "export_expenses", format: "pdf" });
  assert.equal(parseCommand("exportar conclusiones"), null);
});
test("lenguaje natural para idioma, tono y perfil", () => {
  assert.deepEqual(parseCommand("habla en español"), { action: "set_locale", locale: "es" });
  assert.deepEqual(parseCommand("por favor speak English"), { action: "set_locale", locale: "en" });
  assert.deepEqual(parseCommand("cambia a inglés"), { action: "set_locale", locale: "en" });
  assert.deepEqual(parseCommand("habla más cercano"), { action: "set_tone", tone: "cercano" });
  assert.deepEqual(parseCommand("sé más directo"), { action: "set_tone", tone: "directo" });
  assert.deepEqual(parseCommand("be more direct"), { action: "set_tone", tone: "directo" });
  assert.deepEqual(parseCommand("¿recuerdas mi nombre?"), { action: "my_profile" });
  assert.deepEqual(parseCommand("do you remember my name?"), { action: "my_profile" });
});
