import assert from "node:assert/strict";
import test from "node:test";
import { buildTranscript, formatChatTime, transcriptCopy, transcriptFilename } from "./chatExport";

const date = new Date(2026, 11, 16, 12, 30);
const messages = [
  { role: "user" as const, text: "¿Cuánto cuesta?", at: date.getTime(), error: false },
  { role: "bot" as const, text: "Error temporal", at: date.getTime(), error: true },
  { role: "bot" as const, text: "Gratis, Pro y Life.\n\n1. Gratis\n2. Pro", at: date.getTime() },
];

test("genera un TXT legible que omite errores y conserva saltos de línea", () => {
  const out = buildTranscript(messages, { locale: "es", format: "txt", date });
  assert.match(out, /^Conversación con Nexus Life\nGenerada el /);
  assert.match(out, /Tú · \d{2}:\d{2}\n¿Cuánto cuesta\?/);
  assert.match(out, /Nexus · \d{2}:\d{2}\nGratis, Pro y Life\.\n\n1\. Gratis\n2\. Pro/);
  assert.doesNotMatch(out, /Error temporal/);
  assert.ok(out.endsWith("\n"));
});

test("genera Markdown con título y autores en negrita, y traduce al inglés", () => {
  const out = buildTranscript(messages, { locale: "en", format: "md", date });
  assert.match(out, /^# Conversation with Nexus Life\n\n_Generated on /);
  assert.match(out, /\*\*You\*\* · \d{2}:\d{2}\n¿Cuánto cuesta\?/);
  assert.match(out, /\*\*Nexus\*\* · \d{2}:\d{2}\nGratis/);
  assert.doesNotMatch(out, /Error temporal/);
});

test("en TXT limpia las marcas del bot y en Markdown las conserva", () => {
  const rows = [{ role: "bot" as const, text: "Elige **una tarea**:\n\n- Foco\n- Calma", at: date.getTime() }];
  const txt = buildTranscript(rows, { locale: "es", format: "txt", date });
  const md = buildTranscript(rows, { locale: "es", format: "md", date });
  assert.match(txt, /Elige una tarea:\n\n• Foco\n• Calma/);
  assert.match(md, /Elige \*\*una tarea\*\*:\n\n- Foco\n- Calma/);
});

test("sin mensajes devuelve una nota breve", () => {
  const out = buildTranscript([{ role: "bot", text: "x", error: true }], { locale: "es", format: "txt", date });
  assert.match(out, /\(sin mensajes\)\n$/);
});

test("nombre de archivo por idioma y fecha, y utilidades de formato", () => {
  assert.equal(transcriptFilename("es", "txt", date), "nexus-life-conversacion-2026-12-16.txt");
  assert.equal(transcriptFilename("en", "md", date), "nexus-life-conversation-2026-12-16.md");
  assert.match(formatChatTime(date.getTime(), "es"), /^\d{2}:\d{2}$/);
  assert.equal(formatChatTime(undefined, "es"), "");
  assert.equal(transcriptCopy("en").you, "You");
});
