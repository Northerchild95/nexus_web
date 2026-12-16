import assert from "node:assert/strict";
import test from "node:test";
import { detectTopic, pickFollowUps, type ChatTopic } from "./chatFollowUps";

test("detecta el tema de la pregunta en español e inglés", () => {
  assert.equal(detectTopic("¿Cuánto cuesta Nexus Life?"), "price");
  assert.equal(detectTopic("How much does it cost?"), "price");
  assert.equal(detectTopic("¿Cómo registro gastos?"), "finance");
  assert.equal(detectTopic("How do I log expenses?"), "finance");
  assert.equal(detectTopic("Hábitos y rachas"), "habits");
  assert.equal(detectTopic("Modo foco con temporizador"), "focus");
  assert.equal(detectTopic("¿Cuándo sale la app?"), "launch");
  assert.equal(detectTopic("Vincular con Telegram"), "link");
  assert.equal(detectTopic("Qué es Nexus Life"), "what");
  assert.equal(detectTopic("hola"), null);
  assert.equal(detectTopic(""), null);
});

test("propone seguimientos sin repetir la pregunta recién hecha", () => {
  const table: Record<ChatTopic, string[]> = {
    what: ["Funciones", "Precio", "Lanzamiento"],
    features: ["Precio", "Foco"],
    focus: ["Tareas", "Hábitos"],
    tasks: ["Hábitos", "Foco"],
    habits: ["Tareas", "Finanzas"],
    finance: ["Precio", "Funciones"],
    price: ["Funciones", "Lanzamiento"],
    launch: ["Precio", "Funciones"],
    link: ["Funciones", "Precio"],
  };
  assert.deepEqual(pickFollowUps("price", table, "Precio"), ["Funciones", "Lanzamiento"]);
  assert.deepEqual(pickFollowUps("focus", table, "¿cómo funciona el foco?"), ["Tareas", "Hábitos"]);
  assert.deepEqual(pickFollowUps("price", table, "Precio", 1), ["Funciones"]);
  assert.deepEqual(pickFollowUps("launch", { ...table, launch: ["Precio", "Precio", "Precio", "Funciones"] }, "x", 3), ["Precio", "Funciones"]);
});
