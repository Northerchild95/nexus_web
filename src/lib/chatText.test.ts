import assert from "node:assert/strict";
import test from "node:test";
import { chatPlainText, parseChatText, splitBold } from "./chatText";

test("separa negritas sin tocar el resto del texto", () => {
  assert.deepEqual(splitBold("Hola **mundo** y **todos**"), [
    { text: "Hola ", bold: false },
    { text: "mundo", bold: true },
    { text: " y ", bold: false },
    { text: "todos", bold: true },
  ]);
  assert.deepEqual(splitBold("sin formato"), [{ text: "sin formato", bold: false }]);
  assert.deepEqual(splitBold("**suelto"), [{ text: "**suelto", bold: false }]);
  assert.deepEqual(splitBold(""), [{ text: "", bold: false }]);
});

test("reconoce párrafos, listas numeradas y viñetas como las guías del bot", () => {
  const lines = parseChatText("Pasos:\n\n1. Elige una tarea.\n2. Activa el temporizador.\n\n- Sin prisa\n- Con foco\nListo.");
  assert.deepEqual(
    lines.map((l) => [l.kind, l.marker, l.parts.map((p) => p.text).join("")]),
    [
      ["text", "", "Pasos:"],
      ["blank", "", ""],
      ["ordered", "1.", "Elige una tarea."],
      ["ordered", "2.", "Activa el temporizador."],
      ["blank", "", ""],
      ["bullet", "•", "Sin prisa"],
      ["bullet", "•", "Con foco"],
      ["text", "", "Listo."],
    ],
  );
  assert.equal(parseChatText("uno\r\ndos\r\n").length, 2);
  assert.equal(parseChatText("**a** y **b**")[0].parts.filter((p) => p.bold).length, 2);
  const nested = parseChatText("Planes:\n- Gratis\n  - Foco\n    - Sonidos");
  assert.deepEqual(nested.map((l) => l.depth), [0, 0, 1, 2]);
  assert.equal(nested[2].marker, "•");
});

test("el texto plano conserva el contenido y quita las marcas", () => {
  assert.equal(chatPlainText("Hola **mundo**\n\n1. Uno\n- Dos"), "Hola mundo\n\n1. Uno\n• Dos");
});
