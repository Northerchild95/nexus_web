import { guessCategory } from "./actions";
import { matchGuideKey } from "./guides";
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
  // Quita signos de apertura españoles para que «¿recuerdas mi nombre?» sea un comando.
  const t = text.trim().replace(/^[¿¡]+/, "").trim();
  let m: RegExpMatchArray | null;

  // Precio: comando explícito o las preguntas típicas. No incluye «how much» suelto
  // porque eso puede ser una consulta de gastos.
  if (/^\/?(?:precio|precios|planes|price|pricing|cu[aá]nto cuesta|how much does it cost)\b/i.test(t)) {
    return { action: "pricing" };
  }

  if (/^\/?(?:vincular|link|enlazar|conectar)\b/i.test(t)) return { action: "link_start" };
  if (/^\/?(?:desvincular|unlink|desenlazar)\b/i.test(t)) return { action: "unlink_all" };

  // Exportar los gastos del mes: /exportar (CSV y PDF), /exportar csv, /exportar pdf, «exportar gastos en pdf».
  if ((m = t.match(/^\/?export(?:ar|a)?(?:@\w+)?(?:\s+(?:mis\s+|my\s+)?(?:gastos|expenses))?(?:\s+(?:en\s+|as\s+|a\s+)?(csv|pdf|excel))?\s*$/i))) {
    const f = m[1]?.toLowerCase();
    return { action: "export_expenses", format: f === "pdf" ? "pdf" : f === "csv" || f === "excel" ? "csv" : "all" };
  }

  // Guías paso a paso: «cómo funciona el modo foco», «más sobre gastos», «guía de tareas»...
  const guideMatch = t.match(/^\/?(?:gu[ií]a|m[aá]s(?: info| informaci[oó]n)?|detalles?|explica(?:me)?|c[oó]mo funciona(?:n)?|c[oó]mo creo|c[oó]mo registro|c[oó]mo se usa(?:n)?)\s+(?:sobre\s+|de\s+|del\s+|la\s+|el\s+)?(.+)$/i);
  if (guideMatch) {
    const key = matchGuideKey(guideMatch[1]);
    if (key) return { action: "guide", key };
  }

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
  // Idioma: tanto el comando como «habla en español» / «please speak English».
  const localeMatch =
    t.match(/^\/?(?:por favor\s+|please\s+)?(?:idioma|language|lang|habla|hablar|escribe|escribir|responde|responder|cambia|cambiar|usa|usar|speak|talk|write|reply|switch\s+to)\s+(?:a\s+|en\s+|in\s+)?(español|espanol|spanish|inglés|ingles|english|es|en)\b/i)
    ?? t.match(/^\/?(?:por favor\s+|please\s+)?(?:en\s+)(español|espanol|spanish|inglés|ingles|english)\b/i);
  if (localeMatch) {
    return { action: "set_locale", locale: /^(es|español|espanol|spanish)$/i.test(localeMatch[1]) ? "es" : "en" };
  }
  if (/^\/?(?:perfil|mi perfil|my profile|c[oó]mo me llamo|recuerdas mi nombre|do you remember my name|what.s my name|quien soy|who am i)\b/i.test(t)) {
    return { action: "my_profile" };
  }
  if ((m = t.match(/^\/?(?:resumen|digest)\s+(diario|semanal|daily|weekly|off|no|nunca)\b/i))) {
    const frequency = /^(diario|daily)$/i.test(m[1]) ? "daily" : /^(semanal|weekly)$/i.test(m[1]) ? "weekly" : "off";
    return { action: "set_digest", frequency };
  }
  if ((m = t.match(/^\/?(?:zona|timezone|tz)\s+(.+)$/i))) return { action: "set_timezone", timezone: m[1].trim() };
  if (/^\/?(?:deshacer|deshaz|undo)\b/i.test(t)) return { action: "undo" };
  // Tono: «tono directo», pero también «habla más cercano» o «be more direct».
  if ((m = t.match(/^\/?(?:por favor\s+|please\s+)?(?:tono|ton|tone|habla|hablar|s[eé]|ser|be|talk|suena|sound|responde)\s+(?:m[aá]s|more|un poco|a bit|muy|very)?\s*(cercan[ao]|direct[ao]|motivador[a]?|warm|friendly|direct|encouraging|motivational)\b/i))) {
    const tones: Record<string, Tone> = {
      cercano: "cercano", cercana: "cercano", warm: "cercano", friendly: "cercano",
      directo: "directo", directa: "directo", direct: "directo",
      motivador: "motivador", motivadora: "motivador", encouraging: "motivador", motivational: "motivador",
    };
    return { action: "set_tone", tone: tones[m[1].toLowerCase()] };
  }
  // Los botones del menú dinámico incluyen el contador, p. ej. "Mis tareas (3)".
  if (/^(\/tareas|\/tasks|mis tareas|my tasks)(?:\s*\(\d+\))?$/i.test(t)) return { action: "list_tasks" };
  if (/^(\/gastos|\/expenses|mis gastos|my expenses)(?:\s*\(\d+\))?$/i.test(t)) return { action: "query_expenses", period: "month" };
  return null;
}
