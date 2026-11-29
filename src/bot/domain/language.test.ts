import assert from "node:assert/strict";
import test from "node:test";
import { bogotaToday } from "./dates";
import { pickLocale } from "./detect";
import { matchFaq } from "./faq";
import { KNOWLEDGE } from "./knowledge";
import { parseCommand } from "./commands";

test("FAQ por palabras clave en ambos idiomas", () => {
  assert.match(matchFaq("¿Cuánto cuesta?", "es") ?? "", /Planes disponibles/);
  assert.match(matchFaq("what's the price", "en") ?? "", /Available plans/);
  assert.equal(matchFaq("xyzzy", "es"), null);
});
test("cada botón del menú público lleva a una respuesta", () => {
  for (const loc of ["es", "en"] as const) {
    for (const label of KNOWLEDGE[loc].menu) assert.ok(matchFaq(label, loc), `${loc}: "${label}" sin respuesta`);
  }
});
test("la FAQ explica la memoria de 24 horas en ambos idiomas", () => {
  assert.match(matchFaq("¿recuerdas lo que hablamos antes?", "es") ?? "", /24 horas/);
  assert.match(matchFaq("do you remember our chat?", "en") ?? "", /24 hours/);
});
test("cada botón del menú personal es FAQ o comando", () => {
  for (const loc of ["es", "en"] as const) {
    for (const label of KNOWLEDGE[loc].menuPersonal) {
      assert.ok(matchFaq(label, loc) || parseCommand(label), `${loc}: "${label}" no hace nada`);
    }
  }
});
test("detección de idioma por el texto", () => {
  assert.equal(pickLocale("¿Qué es Nexus Life?", "en"), "es");
  assert.equal(pickLocale("what is this app", "es"), "en");
  assert.equal(pickLocale("Habits", "es"), "en");
  assert.equal(pickLocale("???", "en"), "en"); // el chat web respeta el idioma de la página
  assert.equal(pickLocale("???", undefined), "es");
});
test("fecha de Bogotá respeta la zona horaria", () => {
  assert.equal(bogotaToday(new Date("2026-11-08T03:30:00Z")), "2026-11-07"); // 22:30 en Bogotá
  assert.equal(bogotaToday(new Date("2026-11-08T05:30:00Z")), "2026-11-08");
});
