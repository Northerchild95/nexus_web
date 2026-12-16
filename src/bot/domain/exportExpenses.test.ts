import assert from "node:assert/strict";
import test from "node:test";
import {
  buildExpenseExport,
  buildExpensesCsv,
  buildExpensesPdf,
  textWidth,
  toWinAnsi,
} from "./exportExpenses";
import type { Expense, UserData } from "./types";

const today = "2026-12-16";
const expense = (over: Partial<Expense> = {}): Expense => ({
  id: "e1", amount: 18000, category: "food", note: "almuerzo", date: "2026-12-16", ...over,
});
const fresh = (expenses: Expense[]): UserData => ({ expenses, tasks: [], habits: [], lastUpdate: 0 });

/** Extrae las entradas de la tabla xref y comprueba que cada una apunte a su objeto. */
function readXref(pdf: string): { offsets: number[]; startxref: number } {
  const m = pdf.match(/startxref\n(\d+)\n%%EOF/);
  assert.ok(m, "falta startxref/%%EOF");
  const start = Number(m[1]);
  assert.equal(pdf.slice(start, start + 5), "xref\n");
  const body = pdf.slice(start);
  const head = body.match(/^xref\n0 (\d+)\n/);
  assert.ok(head, "cabecera xref inválida");
  const count = Number(head[1]);
  const entries = body.slice(head[0].length).split("\n");
  assert.equal(entries[0], "0000000000 65535 f ");
  const offsets: number[] = [];
  for (let i = 1; i < count; i++) {
    const line = entries[i];
    assert.match(line, /^\d{10} 00000 n $/, `entrada xref ${i} inválida`);
    assert.equal(line.length, 19); // 20 con el \n
    const off = Number(line.slice(0, 10));
    assert.ok(pdf.slice(off, off + `${i} 0 obj`.length) === `${i} 0 obj`, `offset incorrecto para el objeto ${i}`);
    offsets.push(off);
  }
  return { offsets, startxref: start };
}

test("CSV: BOM UTF-8, separador ;, CRLF y cabecera en ambos idiomas", () => {
  const csv = buildExpensesCsv([expense()], "es");
  assert.equal(csv.charCodeAt(0), 0xfeff);
  const bytes = new TextEncoder().encode(csv);
  assert.deepEqual([...bytes.slice(0, 3)], [0xef, 0xbb, 0xbf]);
  assert.ok(csv.includes("\r\n"));
  assert.match(csv, /Fecha;Categoría;Nota;Monto \(COP\)\r\n2026-12-16;comida;almuerzo;18000\r\n$/);
  const en = buildExpensesCsv([expense({ category: "transport", note: "taxi", amount: 5500 })], "en");
  assert.match(en, /Date;Category;Note;Amount \(COP\)\r\n2026-12-16;transport;taxi;5500\r\n$/);
});

test("CSV: ordena por fecha, escapa comillas, separadores y saltos de línea", () => {
  const rows = [
    expense({ id: "b", date: "2026-12-10", note: 'cena; "especial"\ncon Ana' }),
    expense({ id: "a", date: "2026-12-02", note: "taxi", category: "transport", amount: 9000.4 }),
  ];
  const lines = buildExpensesCsv(rows, "es").slice(1).split("\r\n");
  assert.deepEqual(lines[0], "Fecha;Categoría;Nota;Monto (COP)");
  assert.equal(lines[1], "2026-12-02;transporte;taxi;9000");
  assert.equal(lines[2], '2026-12-10;comida;"cena; ""especial""\ncon Ana";18000');
});

test("CSV: neutraliza fórmulas de Excel en las notas", () => {
  const lines = buildExpensesCsv([
    expense({ note: "=HYPERLINK(\"http://x\")" }),
    expense({ id: "e2", note: "+suma" }),
    expense({ id: "e3", note: "@dato" }),
  ], "es").split("\r\n");
  assert.match(lines[1], /;"'=HYPERLINK\(""http:\/\/x""\)";18000$/);
  assert.match(lines[2], /;'\+suma;18000$/);
  assert.match(lines[3], /;'@dato;18000$/);
});

test("exportación: filtra el mes, suma totales y arma los archivos pedidos", () => {
  const data = fresh([
    expense({ id: "a", amount: 10000, date: "2026-12-01" }),
    expense({ id: "b", amount: 5000, date: "2026-12-15", category: "transport", note: "bus" }),
    expense({ id: "c", amount: 99999, date: "2026-11-30", note: "mes anterior" }),
  ]);
  const all = buildExpenseExport(data, "es", today, "all");
  assert.equal(all.month, "2026-12");
  assert.equal(all.count, 2);
  assert.equal(all.total, 15000);
  assert.deepEqual(all.documents.map((d) => [d.filename, d.mime]), [
    ["nexus-gastos-2026-12.csv", "text/csv; charset=utf-8"],
    ["nexus-gastos-2026-12.pdf", "application/pdf"],
  ]);
  const csv = new TextDecoder().decode(all.documents[0].content);
  assert.ok(csv.includes("bus;5000"));
  assert.ok(!csv.includes("mes anterior"));
  assert.equal(all.documents[1].content[0], 0x25); // "%PDF"
  assert.equal(buildExpenseExport(data, "en", today, "csv").documents[0].filename, "nexus-expenses-2026-12.csv");
  assert.deepEqual(buildExpenseExport(data, "es", today, "pdf").documents.map((d) => d.filename), ["nexus-gastos-2026-12.pdf"]);
  assert.deepEqual(buildExpenseExport(fresh([]), "es", today, "all").documents, []);
  assert.equal(buildExpenseExport(fresh([]), "es", today, "all").count, 0);
});

test("PDF: estructura válida, xref correcta y texto con acentos", () => {
  const rows = [
    expense({ id: "a", amount: 12000, note: "Almuerzo (con Ana) \\ café", date: "2026-12-02" }),
    expense({ id: "b", amount: 45000, note: "Mercado — ñandú", category: "other", date: "2026-12-05" }),
  ];
  const pdf = buildExpensesPdf(rows, { locale: "es", today });
  const text = Buffer.from(pdf).toString("latin1");
  assert.ok(text.startsWith("%PDF-1.4\n"));
  assert.ok(text.endsWith("%%EOF\n"));
  const { offsets } = readXref(text);
  assert.equal(offsets.length, 7); // catálogo, páginas, 2 fuentes, info, página, contenido
  assert.match(text, /\/Type \/Pages \/Kids \[6 0 R\] \/Count 1/);
  assert.match(text, /\/BaseFont \/Helvetica \/Encoding \/WinAnsiEncoding/);
  assert.match(text, /\/CreationDate \(D:20261216120000Z\)/);
  // Texto visible (WinAnsi) y paréntesis/backslash escapados.
  assert.ok(text.includes("(Gastos de Nexus Life)"));
  assert.ok(text.includes("(Diciembre de 2026"));
  assert.ok(text.includes("(Categor\u00eda)"));
  assert.ok(text.includes("(Almuerzo \\(con Ana\\) \\\\ caf\u00e9)"));
  assert.ok(text.includes("(Mercado \x97 \u00f1and\u00fa)"));
  assert.ok(text.includes("(Total)"));
  assert.match(text, /\$[\s\xa0]57\.000/);
  assert.match(text, /otros: \$[\s\xa0]45\.000 · comida: \$[\s\xa0]12\.000/); // de mayor a menor
  assert.ok(text.includes("Página 1 de 1"));
  // El contenido del stream coincide con su /Length.
  const stream = text.match(/<< \/Length (\d+) >>\nstream\n([\s\S]*?)\nendstream/);
  assert.ok(stream);
  assert.equal(Buffer.byteLength(stream[2], "latin1"), Number(stream[1]));
  assert.deepEqual(buildExpensesPdf(rows, { locale: "es", today }), pdf); // determinista
});

test("PDF en inglés y paginación de tablas largas", () => {
  const rows = Array.from({ length: 90 }, (_, i) => expense({
    id: `e${i}`, amount: 1000 + i, note: i === 3 ? "" : `gasto ${i}`, date: `2026-12-${String((i % 28) + 1).padStart(2, "0")}`,
    category: (["food", "transport", "leisure", "health", "other"] as const)[i % 5],
  }));
  const pdf = buildExpensesPdf(rows, { locale: "en", today });
  const text = Buffer.from(pdf).toString("latin1");
  const { offsets } = readXref(text);
  const pageCount = Number(text.match(/\/Count (\d+)/)?.[1]);
  assert.equal(pageCount, 3);
  assert.equal(offsets.length, 5 + pageCount * 2);
  assert.ok(text.includes("(Nexus Life expenses)"));
  assert.ok(text.includes("(December 2026"));
  // Los paréntesis del título van escapados dentro de la cadena PDF.
  assert.ok(text.includes("\\(continued\\)"));
  assert.ok(text.includes("Page 1 of 3") && text.includes("Page 3 of 3"));
  assert.equal((text.match(/\/Type \/Page \/Parent/g) ?? []).length, 3);
  // Nota vacía: no se inventa texto, se deja el hueco en gris.
  assert.ok(!text.includes("(gasto 3)"));
});

test("WinAnsi y medidas: acentos español, tipográficos y caracteres no representables", () => {
  assert.equal(toWinAnsi("áéíóúñÑü¿¡"), "áéíóúñÑü¿¡");
  assert.equal(toWinAnsi("€…—•"), String.fromCharCode(0x80, 0x85, 0x97, 0x95));
  assert.equal(toWinAnsi("😀\n\t"), "?  ");
  assert.ok(textWidth("Hola", 10) > 15 && textWidth("Hola", 10, true) > textWidth("Hola", 10));
});
