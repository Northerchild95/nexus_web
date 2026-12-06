import assert from "node:assert/strict";
import test from "node:test";
import { GUIDES, matchGuideKey } from "./guides";
import { GUIDE_KEYS } from "./types";

test("detecta la función aunque el usuario use sinónimos", () => {
  assert.equal(matchGuideKey("cómo funciona el modo foco"), "focus");
  assert.equal(matchGuideKey("temporizador y pomodoro"), "focus");
  assert.equal(matchGuideKey("cómo creo tareas"), "tasks");
  assert.equal(matchGuideKey("habitos y racha"), "habits");
  assert.equal(matchGuideKey("gastos por categoria"), "finance");
  assert.equal(matchGuideKey("resumen diario"), "digest");
  assert.equal(matchGuideKey("cómo funciona la vinculación"), "link");
  assert.equal(matchGuideKey("por que vincular con telegram"), "link");
  assert.equal(matchGuideKey("precio"), null);
});

test("cada guía tiene pasos en ambos idiomas", () => {
  for (const key of GUIDE_KEYS) {
    assert.ok(GUIDES[key].body.es.length > 250, `${key}: guía es demasiado corta`);
    assert.ok(GUIDES[key].body.en.length > 200, `${key}: guía en demasiado corta`);
    assert.match(GUIDES[key].body.es, /1\./);
    assert.match(GUIDES[key].body.en, /1\./);
  }
  assert.match(GUIDES.focus.body.es, /temporizador/);
  assert.match(GUIDES.tasks.body.es, /hecho internet/);
  assert.match(GUIDES.finance.body.es, /18 mil/);
});
