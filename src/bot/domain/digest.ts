import { CATEGORY_LABEL, money } from "./actions";
import { hourIn, todayIn } from "./dates";
import type { BotLocale } from "./knowledge";
import { inPeriod, monthExpenses, pendingTasks } from "./stats";
import type { Category, UserData } from "./types";

/**
 * Texto del resumen proactivo, 100 % determinista y sin IA.
 * Devuelve null si no hay nada relevante: mejor no molestar que enviar un mensaje vacío.
 */
export function buildDigest(d: UserData, locale: BotLocale, timeZone: string, now: Date = new Date()): string | null {
  const T = (es: string, en: string) => (locale === "es" ? es : en);
  const today = todayIn(timeZone, now);
  const hour = hourIn(timeZone, now);
  const greeting = hour < 12 ? T("Buenos días", "Good morning") : hour < 19 ? T("Buenas tardes", "Good afternoon") : T("Buenas noches", "Good evening");
  const name = d.profile?.name;
  const head = `${greeting}${name ? `, ${name}` : ""}.`;

  const pending = pendingTasks(d);
  const dueToday = pending.filter((t) => t.due === today);
  const lines: string[] = [];

  if (dueToday.length) {
    lines.push(T("Tareas que vencen hoy:", "Tasks due today:"));
    dueToday.slice(0, 5).forEach((t) => lines.push(`- ${t.title}`));
  } else if (pending.length) {
    lines.push(T("Tareas pendientes:", "Pending tasks:"));
    pending.slice(0, 5).forEach((t) => lines.push(`- ${t.title}${t.due ? ` · ${t.due}` : ""}`));
  }

  const expenses = monthExpenses(d, today);
  if (expenses.length) {
    const total = expenses.reduce((s, e) => s + e.amount, 0);
    const by = new Map<Category, number>();
    expenses.forEach((e) => by.set(e.category, (by.get(e.category) ?? 0) + e.amount));
    const top = [...by].sort((x, y) => y[1] - x[1])[0][0];
    lines.push(
      locale === "es"
        ? `Gastos de este mes: ${money(total, locale)}, sobre todo en ${CATEGORY_LABEL.es[top]}.`
        : `Spending this month: ${money(total, locale)}, mostly ${CATEGORY_LABEL.en[top]}.`,
    );
  }

  const habits = d.habits.filter((h) => inPeriod(h.date, "week", today));
  if (habits.length) {
    const by = new Map<string, number>();
    habits.forEach((h) => by.set(h.habit, (by.get(h.habit) ?? 0) + 1));
    const parts = [...by]
      .sort((x, y) => y[1] - x[1])
      .slice(0, 3)
      .map(([habit, n]) => `${habit}: ${n} ${T(n === 1 ? "vez" : "veces", n === 1 ? "time" : "times")}`);
    lines.push(`${T("Hábitos (7 días):", "Habits (7 days):")} ${parts.join(", ")}.`);
  }

  if (!lines.length) return null;
  return [head, "", ...lines, "", T("¿Quieres que marquemos algo como hecho?", "Want to mark anything as done?")].join("\n");
}
