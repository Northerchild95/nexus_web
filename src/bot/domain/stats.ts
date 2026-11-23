import type { Period, UserData } from "./types";

/** Funciones puras de agregación: las comparten las respuestas y el menú dinámico. */

export const addDays = (iso: string, n: number) => {
  const d = new Date(`${iso}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
};

export const inPeriod = (d: string, p: Period, today: string) =>
  p === "today" ? d === today : p === "month" ? d.slice(0, 7) === today.slice(0, 7) : d >= addDays(today, -6) && d <= today;

export const pendingTasks = (d: UserData) => d.tasks.filter((t) => !t.done);

export const monthExpenses = (d: UserData, today: string) => d.expenses.filter((e) => inPeriod(e.date, "month", today));
