import { pricingSummary } from "../../lib/pricing";
import { norm } from "./faq";
import { GUIDES } from "./guides";
import type { BotLocale } from "./knowledge";
import { inPeriod, monthExpenses, pendingTasks } from "./stats";
import type { Action, Category, DigestFrequency, Period, UndoEntry, UserData } from "./types";
import { TONE_LABEL } from "./tones";

const LABEL: Record<BotLocale, Record<Category, string>> = {
  es: { food: "comida", transport: "transporte", leisure: "ocio", health: "salud", other: "otros" },
  en: { food: "food", transport: "transport", leisure: "leisure", health: "health", other: "other" },
};
const PERIOD: Record<BotLocale, Record<Period, string>> = {
  es: { today: "de hoy", week: "de los últimos 7 días", month: "de este mes" },
  en: { today: "today", week: "in the last 7 days", month: "this month" },
};
const PRIO: Record<BotLocale, Record<string, string>> = {
  es: { high: "alta", medium: "media", low: "baja" },
  en: { high: "high", medium: "medium", low: "low" },
};
export { LABEL as CATEGORY_LABEL };

const DIGEST_LABEL: Record<DigestFrequency, { es: string; en: string }> = {
  off: { es: "desactivado", en: "off" },
  daily: { es: "diario", en: "daily" },
  weekly: { es: "semanal", en: "weekly" },
};

export const money = (n: number, loc: BotLocale) =>
  new Intl.NumberFormat(loc === "es" ? "es-CO" : "en-US", { style: "currency", currency: "COP", maximumFractionDigits: 0 }).format(n);
const id = () => Math.random().toString(36).slice(2, 8);

/** Pila inversa acotada: permite /deshacer sin guardar copias completas de los datos. */
const remember = (d: UserData, entry: UndoEntry) => {
  d.undo = [...(d.undo ?? []), entry].slice(-10);
};

/** Una frase extra opcional con los propios datos del usuario: sin red, sin IA y sin latencia. */
const extraExpense = (d: UserData, cat: Category, loc: BotLocale, today: string): string => {
  const rows = monthExpenses(d, today);
  if (rows.length < 2) return "";
  const total = rows.reduce((s, e) => s + e.amount, 0);
  const by = new Map<Category, number>();
  rows.forEach((e) => by.set(e.category, (by.get(e.category) ?? 0) + e.amount));
  const top = [...by].sort((x, y) => y[1] - x[1])[0][0];
  return loc === "es"
    ? ` Ya llevas ${rows.length} gastos este mes: ${money(total, loc)}, la mayor parte en ${LABEL.es[top]}.`
    : ` That's ${rows.length} expenses this month: ${money(total, loc)}, mostly ${LABEL.en[top]}.`;
};
const extraTask = (d: UserData, loc: BotLocale): string => {
  const n = pendingTasks(d).length;
  return n < 2 ? "" : loc === "es" ? ` Ahora tienes ${n} tareas pendientes.` : ` You have ${n} pending tasks now.`;
};
const extraHabit = (d: UserData, habit: string, loc: BotLocale, today: string): string => {
  const n = d.habits.filter((h) => norm(h.habit).includes(norm(habit)) && inPeriod(h.date, "week", today)).length;
  return n < 2 ? "" : loc === "es" ? ` Ya van ${n} veces en los últimos 7 días.` : ` That's ${n} times in the last 7 days.`;
};
const extraDone = (d: UserData, loc: BotLocale): string => {
  const n = pendingTasks(d).length;
  if (!n) return "";
  if (n === 1) return loc === "es" ? " Te queda 1 pendiente." : " 1 left to do.";
  return loc === "es" ? ` Te quedan ${n} pendientes.` : ` ${n} left to do.`;
};

export function guessCategory(note: string): Category {
  const n = norm(note);
  if (/almuerzo|cena|desayuno|comida|restaurante|mercado|super|cafe|food|lunch|dinner|breakfast|grocer/.test(n)) return "food";
  if (/taxi|uber|bus|gasolina|transporte|metro|peaje|transport|fuel|gas\b/.test(n)) return "transport";
  if (/cine|juego|ocio|fiesta|salida|netflix|leisure|movie|game|party/.test(n)) return "leisure";
  if (/farmacia|medic|salud|doctor|health|pharmacy/.test(n)) return "health";
  return "other";
}

/** Aplica la acción sobre los datos. `changed` indica si hay que guardar. */
export function execute(a: Action, d: UserData, loc: BotLocale, today: string): { text: string; changed: boolean } {
  const T = (es: string, en: string) => (loc === "es" ? es : en);
  switch (a.action) {
    case "add_expense": {
      const expenseId = id();
      d.expenses.push({ id: expenseId, amount: a.amount, category: a.category, note: a.note, date: a.date ?? today });
      remember(d, { kind: "expense", id: expenseId });
      const note = a.note ? ` (${a.note})` : "";
      const out = T(`Gasto guardado: ${money(a.amount, loc)} en ${LABEL.es[a.category]}${note}.`, `Expense saved: ${money(a.amount, loc)} in ${LABEL.en[a.category]}${note}.`);
      return { changed: true, text: out + extraExpense(d, a.category, loc, today) };
    }
    case "add_task": {
      const taskId = id();
      d.tasks.push({ id: taskId, title: a.title, due: a.due, priority: a.priority, done: false });
      remember(d, { kind: "task", id: taskId });
      const due = a.due ? T(`, vence ${a.due}`, `, due ${a.due}`) : "";
      const out = T(`Tarea guardada: ${a.title}${due} (prioridad ${PRIO.es[a.priority]}).`, `Task saved: ${a.title}${due} (${PRIO.en[a.priority]} priority).`);
      return { changed: true, text: out + extraTask(d, loc) };
    }
    case "complete_task": {
      const t = d.tasks.find((x) => !x.done && norm(x.title).includes(norm(a.match)));
      if (!t) return { changed: false, text: T(`No encontré una tarea pendiente que coincida con «${a.match}».`, `I couldn't find a pending task matching "${a.match}".`) };
      t.done = true;
      remember(d, { kind: "complete", id: t.id });
      return { changed: true, text: T(`Tarea completada: ${t.title}.`, `Task completed: ${t.title}.`) + extraDone(d, loc) };
    }
    case "list_tasks": {
      const pending = d.tasks.filter((t) => !t.done);
      if (!pending.length) return { changed: false, text: T("No tienes tareas pendientes.", "You have no pending tasks.") };
      const lines = pending.slice(0, 15).map((t, i) => `${i + 1}. ${t.title}${t.due ? ` · ${t.due}` : ""} [${PRIO[loc][t.priority]}]`);
      return { changed: false, text: `${T("Tareas pendientes:", "Pending tasks:")}\n${lines.join("\n")}` };
    }
    case "add_habit": {
      remember(d, { kind: "habit", index: d.habits.length });
      d.habits.push({ habit: a.habit, date: a.date ?? today });
      const out = T(`Hábito registrado: ${a.habit} (${a.date ?? "hoy"}).`, `Habit logged: ${a.habit} (${a.date ?? "today"}).`);
      return { changed: true, text: out + extraHabit(d, a.habit, loc, today) };
    }
    case "set_name": {
      remember(d, { kind: "name", previous: d.profile?.name });
      d.profile = { ...d.profile, name: a.name };
      return { changed: true, text: T(`Listo, desde ahora te llamaré ${a.name}.`, `Got it, I'll call you ${a.name} from now on.`) };
    }
    case "set_locale": {
      remember(d, { kind: "locale", previous: d.profile?.locale });
      d.profile = { ...d.profile, locale: a.locale };
      return { changed: true, text: a.locale === "es" ? "Idioma guardado: español." : "Language saved: English." };
    }
    case "set_tone": {
      remember(d, { kind: "tone", previous: d.profile?.tone });
      d.profile = { ...d.profile, tone: a.tone };
      return { changed: true, text: T(`Tono cambiado: ${TONE_LABEL[a.tone].es}.`, `Tone set: ${TONE_LABEL[a.tone].en}.`) };
    }
    case "set_digest": {
      remember(d, { kind: "digest", previous: d.profile?.digest });
      d.profile = { ...d.profile, digest: a.frequency };
      return {
        changed: true,
        text: a.frequency === "off"
          ? T("Resúmenes desactivados.", "Digests turned off.")
          : T(`Resumen ${DIGEST_LABEL[a.frequency].es} activado. Te lo enviaré por aquí.`, `${DIGEST_LABEL[a.frequency].en} digest enabled. I'll send it here.`),
      };
    }
    case "set_timezone": {
      remember(d, { kind: "timezone", previous: d.profile?.timezone });
      d.profile = { ...d.profile, timezone: a.timezone };
      return { changed: true, text: T(`Zona horaria guardada: ${a.timezone}.`, `Time zone saved: ${a.timezone}.`) };
    }
    case "pricing":
      return { changed: false, text: pricingSummary(loc) };
    // El caso de uso arma los archivos y los adjunta; aquí solo hay un texto de respaldo.
    case "export_expenses":
      return { changed: false, text: T("Preparando exportación…", "Preparing export…") };
    // El caso de uso sustituye estos textos por el resultado real de la operación de vínculo.
    case "link_start":
      return { changed: false, text: T("Generando código…", "Generating code…") };
    case "unlink_all":
      return { changed: false, text: T("Desvinculando…", "Unlinking…") };
    case "guide":
      return { changed: false, text: GUIDES[a.key].body[loc] };
    case "my_profile": {
      const p = d.profile;
      if (!p?.name) {
        return { changed: false, text: T("Todavía no sé tu nombre. Dime «llámame X» y lo recordaré.", "I don't know your name yet. Say \"call me X\" and I'll remember it.") };
      }
      const language = p.locale === "en" ? "English" : "español";
      const tone = p.tone ? TONE_LABEL[p.tone][loc] : "";
      const digest = p.digest && p.digest !== "off" ? DIGEST_LABEL[p.digest][loc] : "";
      return {
        changed: false,
        text: loc === "es"
          ? `¡Claro! Te llamas ${p.name}. Hablamos en ${language}${tone ? `, con tono ${tone}` : ""}${digest ? ` y resumen ${digest}` : ""}.`
          : `Of course! Your name is ${p.name}. We chat in ${language}${tone ? ` with a ${tone} tone` : ""}${digest ? ` and a ${digest} digest` : ""}.`,
      };
    }
    case "undo": {
      const stack = d.undo ?? [];
      const last = stack[stack.length - 1];
      if (!last) return { changed: false, text: T("No hay nada que deshacer.", "Nothing to undo.") };
      d.undo = stack.slice(0, -1);
      let text: string;
      switch (last.kind) {
        case "expense": {
          const i = d.expenses.findIndex((e) => e.id === last.id);
          if (i >= 0) d.expenses.splice(i, 1);
          text = T("Último gasto eliminado.", "Last expense removed.");
          break;
        }
        case "task": {
          const i = d.tasks.findIndex((t) => t.id === last.id);
          if (i >= 0) d.tasks.splice(i, 1);
          text = T("Última tarea eliminada.", "Last task removed.");
          break;
        }
        case "habit": {
          if (last.index >= 0 && last.index < d.habits.length) d.habits.splice(last.index, 1);
          text = T("Último hábito eliminado.", "Last habit removed.");
          break;
        }
        case "complete": {
          const task = d.tasks.find((t) => t.id === last.id);
          if (task) task.done = false;
          text = T("Tarea marcada como pendiente de nuevo.", "Task marked as pending again.");
          break;
        }
        case "name":
          d.profile = { ...d.profile, name: last.previous };
          text = T("Nombre anterior restaurado.", "Previous name restored.");
          break;
        case "locale":
          d.profile = { ...d.profile, locale: last.previous };
          text = T("Idioma anterior restaurado.", "Previous language restored.");
          break;
        case "tone":
          d.profile = { ...d.profile, tone: last.previous };
          text = T("Tono anterior restaurado.", "Previous tone restored.");
          break;
        case "digest":
          d.profile = { ...d.profile, digest: last.previous };
          text = T("Preferencia de resumen restaurada.", "Digest preference restored.");
          break;
        case "timezone":
          d.profile = { ...d.profile, timezone: last.previous };
          text = T("Zona horaria restaurada.", "Time zone restored.");
          break;
      }
      return { changed: true, text };
    }
    case "query_expenses": {
      const rows = d.expenses.filter((e) => inPeriod(e.date, a.period, today) && (!a.category || e.category === a.category));
      const cat = a.category ? ` ${T("en", "in")} ${LABEL[loc][a.category]}` : "";
      if (!rows.length) return { changed: false, text: T(`No hay gastos${cat} ${PERIOD.es[a.period]}.`, `No expenses${cat} ${PERIOD.en[a.period]}.`) };
      const total = rows.reduce((s, e) => s + e.amount, 0);
      const by = new Map<Category, number>();
      rows.forEach((e) => by.set(e.category, (by.get(e.category) ?? 0) + e.amount));
      const lines = [...by].sort((x, y) => y[1] - x[1]).map(([c, v]) => `- ${LABEL[loc][c]}: ${money(v, loc)}`);
      return { changed: false, text: `${T("Gastos", "Expenses")}${cat} ${PERIOD[loc][a.period]}: ${money(total, loc)}\n${lines.join("\n")}` };
    }
    case "query_habits": {
      const rows = d.habits.filter((h) => inPeriod(h.date, a.period, today) && (!a.habit || norm(h.habit).includes(norm(a.habit))));
      if (!rows.length) return { changed: false, text: T(`No hay hábitos registrados ${PERIOD.es[a.period]}.`, `No habits logged ${PERIOD.en[a.period]}.`) };
      const by = new Map<string, number>();
      rows.forEach((h) => by.set(h.habit, (by.get(h.habit) ?? 0) + 1));
      const lines = [...by].map(([h, n]) => `- ${h}: ${n} ${T(n === 1 ? "vez" : "veces", n === 1 ? "time" : "times")}`);
      return { changed: false, text: `${T("Hábitos", "Habits")} ${PERIOD[loc][a.period]}:\n${lines.join("\n")}` };
    }
    default:
      return { changed: false, text: "" };
  }
}
