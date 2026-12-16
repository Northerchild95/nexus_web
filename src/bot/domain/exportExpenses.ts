import { CATEGORY_LABEL, money } from "./actions";
import type { BotLocale } from "./knowledge";
import { monthExpenses } from "./stats";
import type { Category, Expense, ExportFormat, UserData } from "./types";

export type ExpenseDocument = { filename: string; content: Uint8Array; mime: string };
export type ExpenseExport = { month: string; count: number; total: number; documents: ExpenseDocument[] };

const sortedByDate = (rows: readonly Expense[]): Expense[] =>
  [...rows].sort((a, b) => (a.date < b.date ? -1 : a.date > b.date ? 1 : 0));

const totalOf = (rows: readonly Expense[]): number => rows.reduce((sum, e) => sum + e.amount, 0);

const byCategory = (rows: readonly Expense[]): [Category, number][] => {
  const map = new Map<Category, number>();
  for (const e of rows) map.set(e.category, (map.get(e.category) ?? 0) + e.amount);
  return [...map].sort((a, b) => b[1] - a[1]);
};

/** Texto seguro para Excel: evita que una nota se interprete como fórmula al abrir el CSV. */
function excelSafe(value: string): string {
  return /^[=+\-@\t\r]/.test(value) ? `'${value}` : value;
}

function csvCell(value: string | number): string {
  const text = String(value);
  return /[";\r\n]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
}

/**
 * CSV compatible con Excel: BOM UTF-8 (acentos correctos), separador `;` (Excel en español),
 * saltos CRLF, importes numéricos sin separadores de miles y celdas escapadas.
 */
export function buildExpensesCsv(rows: readonly Expense[], locale: BotLocale): string {
  const header = locale === "es"
    ? ["Fecha", "Categoría", "Nota", "Monto (COP)"]
    : ["Date", "Category", "Note", "Amount (COP)"];
  const lines = [header.map(csvCell).join(";")];
  for (const e of sortedByDate(rows)) {
    lines.push([
      csvCell(e.date),
      csvCell(CATEGORY_LABEL[locale][e.category]),
      csvCell(excelSafe(e.note ?? "")),
      csvCell(Math.round(e.amount)),
    ].join(";"));
  }
  return `\uFEFF${lines.join("\r\n")}\r\n`;
}

/* ------------------------------- PDF mínimo ------------------------------- */

const PAGE_W = 595.28; // A4 en puntos
const PAGE_H = 841.89;
const LEFT = 40;
const RIGHT = PAGE_W - 40;
const TABLE_W = RIGHT - LEFT;
const ROW_H = 17;
const INK = "0.059 0.090 0.165";
const MUTED = "0.361 0.424 0.525";
const BRAND = "0.145 0.388 0.922";
const LINE = "0.886 0.910 0.941";
const HEAD_FILL = "0.937 0.965 0.996";
const ZEBRA = "0.984 0.988 0.996";

// Anchos AFM de Helvetica y Helvetica-Bold para los caracteres ASCII imprimibles (32..126).
const W_REG = [
  278, 278, 355, 556, 556, 889, 667, 191, 333, 333, 389, 584, 278, 333, 278, 278,
  556, 556, 556, 556, 556, 556, 556, 556, 556, 556, 278, 278, 584, 584, 584, 556,
  1015, 667, 667, 722, 722, 667, 611, 778, 722, 278, 500, 667, 556, 833, 722, 778,
  667, 778, 722, 667, 611, 722, 667, 944, 667, 667, 611, 278, 278, 278, 469, 556,
  333, 556, 556, 500, 556, 556, 278, 556, 556, 222, 222, 500, 222, 833, 556, 556,
  556, 556, 333, 500, 278, 556, 500, 722, 500, 500, 500, 334, 260, 334, 584,
];
const W_BOLD = [
  278, 333, 474, 556, 556, 889, 722, 238, 333, 333, 389, 584, 278, 333, 278, 278,
  556, 556, 556, 556, 556, 556, 556, 556, 556, 556, 333, 333, 584, 584, 584, 611,
  975, 722, 722, 722, 722, 667, 611, 778, 722, 278, 556, 722, 611, 833, 722, 778,
  667, 778, 722, 667, 611, 722, 667, 944, 667, 667, 611, 333, 278, 333, 584, 556,
  333, 556, 611, 556, 611, 556, 333, 611, 611, 278, 278, 556, 278, 889, 611, 611,
  611, 611, 389, 556, 333, 611, 556, 778, 556, 556, 500, 389, 280, 389, 584,
];

// Caracteres tipográficos de Windows-1252 que no están en Latin-1 (0x80–0x9F).
const CP1252: Record<string, number> = {
  "€": 0x80, "‚": 0x82, "ƒ": 0x83, "„": 0x84, "…": 0x85, "†": 0x86, "‡": 0x87,
  "ˆ": 0x88, "‰": 0x89, "Š": 0x8a, "‹": 0x8b, "Œ": 0x8c, "Ž": 0x8e, "‘": 0x91,
  "’": 0x92, "“": 0x93, "”": 0x94, "•": 0x95, "–": 0x96, "—": 0x97, "˜": 0x98,
  "™": 0x99, "š": 0x9a, "›": 0x9b, "œ": 0x9c, "ž": 0x9e, "Ÿ": 0x9f,
};

/** Convierte texto Unicode a WinAnsi (una JS string donde cada char es un byte 0–255). */
export function toWinAnsi(text: string): string {
  let out = "";
  for (const ch of text) {
    const code = ch.codePointAt(0) ?? 63;
    if (code === 0x0a || code === 0x0d || code === 0x09) out += " ";
    else if (code >= 0x20 && code <= 0x7e) out += ch;
    else if (code >= 0xa0 && code <= 0xff) out += ch;
    else if (CP1252[ch] !== undefined) out += String.fromCharCode(CP1252[ch]);
    else out += "?";
  }
  return out;
}

const charWidth = (ch: string, bold: boolean): number => {
  const code = toWinAnsi(ch).charCodeAt(0) || 32;
  if (code >= 32 && code <= 126) return (bold ? W_BOLD : W_REG)[code - 32];
  // Letras acentuadas: se mide como su letra base (suficiente para alinear y truncar).
  const base = ch.normalize("NFD").replace(/[\u0300-\u036f]/g, "");
  const baseCode = base.length === 1 ? base.charCodeAt(0) : 0;
  if (baseCode >= 32 && baseCode <= 126) return (bold ? W_BOLD : W_REG)[baseCode - 32];
  return bold ? 611 : 556;
};

export function textWidth(text: string, size: number, bold = false): number {
  let units = 0;
  for (const ch of text) units += charWidth(ch, bold);
  return (units * size) / 1000;
}

function truncateToWidth(text: string, maxWidth: number, size: number, bold = false): string {
  if (textWidth(text, size, bold) <= maxWidth) return text;
  const ellipsis = "…";
  let out = "";
  for (const ch of text) {
    if (textWidth(out + ch + ellipsis, size, bold) > maxWidth) break;
    out += ch;
  }
  return `${out.trimEnd()}${ellipsis}`;
}

const pdfEscape = (value: string): string => value.replace(/\\/g, "\\\\").replace(/\(/g, "\\(").replace(/\)/g, "\\)");

type TextOpts = { bold?: boolean; color?: string; align?: "left" | "right" };

function textOp(x: number, y: number, value: string, size: number, opts: TextOpts = {}): string {
  const encoded = pdfEscape(toWinAnsi(value));
  const px = opts.align === "right" ? x - textWidth(value, size, opts.bold) : x;
  return `${opts.color ?? INK} rg BT /${opts.bold ? "F2" : "F1"} ${size} Tf 1 0 0 1 ${px.toFixed(2)} ${y.toFixed(2)} Tm (${encoded}) Tj ET`;
}

function wrapParts(parts: string[], sep: string, maxWidth: number, size: number): string[] {
  const lines: string[] = [];
  let current = "";
  for (const part of parts) {
    const next = current ? `${current}${sep}${part}` : part;
    if (current && textWidth(next, size) > maxWidth) {
      lines.push(current);
      current = part;
    } else {
      current = next;
    }
  }
  if (current) lines.push(current);
  return lines;
}

function monthLabel(iso: string, locale: BotLocale): string {
  const raw = new Intl.DateTimeFormat(locale === "es" ? "es-CO" : "en-US", {
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  }).format(new Date(`${iso.slice(0, 7)}-15T12:00:00Z`));
  return raw.charAt(0).toUpperCase() + raw.slice(1);
}

function dayLabel(iso: string, locale: BotLocale): string {
  return new Intl.DateTimeFormat(locale === "es" ? "es-CO" : "en-US", {
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  }).format(new Date(`${iso}T12:00:00Z`));
}

/**
 * PDF de gastos escrito a mano (sin dependencias): A4, Helvetica con WinAnsiEncoding (acentos y ñ),
 * cabecera con periodo y total, tabla paginada, total, desglose por categoría y pie con página.
 */
export function buildExpensesPdf(rows: readonly Expense[], opts: { locale: BotLocale; today: string }): Uint8Array {
  const { locale, today } = opts;
  const T = (es: string, en: string) => (locale === "es" ? es : en);
  const list = sortedByDate(rows);
  const total = totalOf(list);
  const month = monthLabel(today, locale);
  const title = T("Gastos de Nexus Life", "Nexus Life expenses");
  const headers = locale === "es" ? ["Fecha", "Categoría", "Nota", "Monto (COP)"] : ["Date", "Category", "Note", "Amount (COP)"];
  const periodLine = `${month} · ${list.length} ${T(list.length === 1 ? "gasto" : "gastos", list.length === 1 ? "expense" : "expenses")} · ${T("Total", "Total")}: ${money(total, locale)}`;
  const generatedLine = `${T("Generado el", "Generated on")} ${dayLabel(today, locale)} · ${T("Moneda: COP", "Currency: COP")}`;
  const COL = { date: 48, cat: 126, note: 228, amount: RIGHT - 6 };
  const NOTE_W = 248;

  const pages: string[][] = [];
  let ops: string[] = [];
  const newPage = () => {
    ops = [];
    pages.push(ops);
  };
  const header = (bottom: number) => {
    ops.push(`${HEAD_FILL} rg ${LEFT} ${bottom} ${TABLE_W} 22 re f`);
    const base = bottom + 6.8;
    ops.push(textOp(COL.date, base, headers[0], 8.5, { bold: true, color: BRAND }));
    ops.push(textOp(COL.cat, base, headers[1], 8.5, { bold: true, color: BRAND }));
    ops.push(textOp(COL.note, base, headers[2], 8.5, { bold: true, color: BRAND }));
    ops.push(textOp(COL.amount, base, headers[3], 8.5, { bold: true, color: BRAND, align: "right" }));
  };
  const startTable = (first: boolean): number => {
    if (first) {
      ops.push(`${BRAND} rg ${LEFT} ${(PAGE_H - 31).toFixed(2)} 34 3 re f`);
      ops.push(textOp(LEFT, 788, title, 18, { bold: true, color: INK }));
      ops.push(textOp(LEFT, 768, periodLine, 10, { color: MUTED }));
      ops.push(textOp(LEFT, 753, generatedLine, 8.5, { color: MUTED }));
      header(704);
      return 704;
    }
    ops.push(textOp(LEFT, 809, `${title} (${T("continuación", "continued")})`, 10.5, { bold: true, color: MUTED }));
    header(778);
    return 778;
  };

  newPage();
  let rowTop = startTable(true);
  list.forEach((e, index) => {
    if (rowTop - ROW_H < 64) {
      newPage();
      rowTop = startTable(false);
    }
    const bottom = rowTop - ROW_H;
    if (index % 2 === 1) ops.push(`${ZEBRA} rg ${LEFT} ${bottom} ${TABLE_W} ${ROW_H} re f`);
    const base = bottom + 5.3;
    const note = truncateToWidth(e.note ?? "", NOTE_W, 9.2);
    ops.push(textOp(COL.date, base, e.date, 9.2, { color: INK }));
    ops.push(textOp(COL.cat, base, CATEGORY_LABEL[locale][e.category], 9.2, { color: INK }));
    ops.push(textOp(COL.note, base, note, 9.2, { color: note ? INK : MUTED }));
    ops.push(textOp(COL.amount, base, money(e.amount, locale), 9.2, { color: INK, align: "right" }));
    rowTop = bottom;
  });

  // Total + desglose por categoría: si no caben juntos, pasan a una página nueva.
  const parts = byCategory(list).map(([cat, value]) => `${CATEGORY_LABEL[locale][cat]}: ${money(value, locale)}`);
  const breakdown = wrapParts(parts, " · ", TABLE_W, 8.5);
  const blockHeight = 34 + 16 + breakdown.length * 11.5;
  if (rowTop - blockHeight < 56) {
    newPage();
    rowTop = startTable(false);
  }
  const ruleY = rowTop - 10;
  ops.push(`${LINE} RG 0.6 w ${LEFT} ${ruleY.toFixed(2)} m ${RIGHT.toFixed(2)} ${ruleY.toFixed(2)} l S`);
  const totalY = rowTop - 27;
  ops.push(textOp(LEFT, totalY, T("Total", "Total"), 10.5, { bold: true, color: INK }));
  ops.push(textOp(COL.amount, totalY, money(total, locale), 10.5, { bold: true, color: INK, align: "right" }));
  breakdown.forEach((line, i) => ops.push(textOp(LEFT, totalY - 17 - i * 11.5, line, 8.5, { color: MUTED })));

  // Pie de página en todas las hojas.
  pages.forEach((pageOps, i) => {
    const footer = `Nexus Life · ${T("Página", "Page")} ${i + 1} ${T("de", "of")} ${pages.length}`;
    const w = textWidth(footer, 8);
    pageOps.push(textOp((PAGE_W - w) / 2, 30, footer, 8, { color: MUTED }));
  });

  // Ensamblado: 1 catálogo, 2 páginas, 3/4 fuentes, 5 info, y luego pares página/contenido.
  const objects: string[] = [];
  objects[0] = "<< /Type /Catalog /Pages 2 0 R >>";
  objects[1] = `<< /Type /Pages /Kids [${pages.map((_, i) => `${6 + i * 2} 0 R`).join(" ")}] /Count ${pages.length} >>`;
  objects[2] = "<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>";
  objects[3] = "<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold /Encoding /WinAnsiEncoding >>";
  objects[4] = `<< /Title (${pdfEscape(toWinAnsi(title))}) /Producer (Nexus Life) /Creator (Nexus Life) /CreationDate (D:${today.replace(/-/g, "")}120000Z) >>`;
  pages.forEach((pageOps, i) => {
    const content = pageOps.join("\n");
    const pageObj = 6 + i * 2;
    const contentObj = pageObj + 1;
    objects[pageObj - 1] = `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${PAGE_W} ${PAGE_H}] /Resources << /Font << /F1 3 0 R /F2 4 0 R >> >> /Contents ${contentObj} 0 R >>`;
    objects[contentObj - 1] = `<< /Length ${Buffer.byteLength(content, "latin1")} >>\nstream\n${content}\nendstream`;
  });

  let pdf = "%PDF-1.4\n%\xE2\xE3\xCF\xD3\n";
  const offsets: number[] = [];
  objects.forEach((body, i) => {
    offsets.push(Buffer.byteLength(pdf, "latin1"));
    pdf += `${i + 1} 0 obj\n${body}\nendobj\n`;
  });
  const xref = Buffer.byteLength(pdf, "latin1");
  pdf += `xref\n0 ${objects.length + 1}\n0000000000 65535 f \n`;
  for (const off of offsets) pdf += `${String(off).padStart(10, "0")} 00000 n \n`;
  pdf += `trailer\n<< /Size ${objects.length + 1} /Root 1 0 R /Info 5 0 R >>\nstartxref\n${xref}\n%%EOF\n`;
  return new Uint8Array(Buffer.from(pdf, "latin1"));
}

/** Prepara los archivos pedidos con los gastos del mes de `today`. Si no hay gastos, no genera documentos. */
export function buildExpenseExport(data: UserData, locale: BotLocale, today: string, format: ExportFormat): ExpenseExport {
  const rows = monthExpenses(data, today);
  const month = today.slice(0, 7);
  const base = locale === "es" ? `nexus-gastos-${month}` : `nexus-expenses-${month}`;
  const documents: ExpenseDocument[] = [];
  if (rows.length) {
    if (format === "all" || format === "csv") {
      documents.push({
        filename: `${base}.csv`,
        content: new TextEncoder().encode(buildExpensesCsv(rows, locale)),
        mime: "text/csv; charset=utf-8",
      });
    }
    if (format === "all" || format === "pdf") {
      documents.push({
        filename: `${base}.pdf`,
        content: buildExpensesPdf(rows, { locale, today }),
        mime: "application/pdf",
      });
    }
  }
  return { month, count: rows.length, total: totalOf(rows), documents };
}
