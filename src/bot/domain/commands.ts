import { guessCategory } from "./actions";
import type { Action, Tone } from "./types";

function parseAmount(raw: string): number | null {
  let s = raw.replace(/\s/g, "").toLowerCase();
  const k = s.endsWith("k") || s.endsWith("mil");
  s = s.replace(/mil$|k$/, "");
  s = /^\d{1,3}([.,]\d{3})+$/.test(s) ? s.replace(/[.,]/g, "") : s.replace(",", ".");
  const n = Number(s) * (k ? 1000 : 1);
  return Number.isFinite(n) && n > 0 ? Math.round(n) : null;
}

/** Comandos exactos que no necesitan IA. Devuelve null si el texto no es un comando. */
export function parseCommand(text: string): Action | null {
  const t = text.trim();
  let m: RegExpMatchArray | null;

  if ((m = t.match(/^\/?(?:gast[eé]|gasto|expense|spent)\s+(\S+)\s*(.*)$/i))) {
    let rest = m[2];
    let raw = m[1];
    if (/^mil\b/i.test(rest)) { // "18 mil" → "18mil"
      raw += "mil";
      rest = rest.replace(/^mil\b\s*/i, "");
    }
    const amount = parseAmount(raw);
    if (amount) {
      const note = rest.replace(/^(en|on|in|de|for)\s+/i, "").trim();
      return { action: "add_expense", amount, category: guessCategory(note), note };
    }
  }
  if ((m = t.match(/^\/?(?:tarea|task|todo)\s+(.+)$/i))) return { action: "add_task", title: m[1].trim(), priority: "medium" };
  if ((m = t.match(/^\/?(?:hecho|listo|done|completar|complete)\s+(.+)$/i))) return { action: "complete_task", match: m[1].trim() };
  if ((m = t.match(/^\/?(?:habito|hábito|habit)\s+(.+)$/i))) return { action: "add_habit", habit: m[1].trim() };
  if ((m = t.match(/^\/?(?:llamame|llámame|nombre|name)\s+(.+)$/i))) return { action: "set_name", name: m[1].trim() };
  if ((m = t.match(/^\/?(?:idioma|language|lang)\s+(español|espanol|spanish|inglés|ingles|english|es|en)\b/i))) {
    return { action: "set_locale", locale: /^(es|español|espanol|spanish)$/i.test(m[1]) ? "es" : "en" };
  }
  if ((m = t.match(/^\/?(?:resumen|digest)\s+(diario|semanal|daily|weekly|off|no|nunca)\b/i))) {
    const frequency = /^(diario|daily)$/i.test(m[1]) ? "daily" : /^(semanal|weekly)$/i.test(m[1]) ? "weekly" : "off";
    return { action: "set_digest", frequency };
  }
  if ((m = t.match(/^\/?(?:zona|timezone|tz)\s+(.+)$/i))) return { action: "set_timezone", timezone: m[1].trim() };
  if (/^\/?(?:deshacer|deshaz|undo)\b/i.test(t)) return { action: "undo" };
  if ((m = t.match(/^\/?tono\s+(cercano|directo|motivador|warm|direct|encouraging)\b/i))) {
    const tones: Record<string, Tone> = {
      cercano: "cercano", warm: "cercano",
      directo: "directo", direct: "directo",
      motivador: "motivador", encouraging: "motivador",
    };
    return { action: "set_tone", tone: tones[m[1].toLowerCase()] };
  }
  // Los botones del menú dinámico incluyen el contador, p. ej. "Mis tareas (3)".
  if (/^(\/tareas|\/tasks|mis tareas|my tasks)(?:\s*\(\d+\))?$/i.test(t)) return { action: "list_tasks" };
  if (/^(\/gastos|\/expenses|mis gastos|my expenses)(?:\s*\(\d+\))?$/i.test(t)) return { action: "query_expenses", period: "month" };
  return null;
}
