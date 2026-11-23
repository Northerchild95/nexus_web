import type { Knowledge } from "./knowledge";
import { monthExpenses, pendingTasks } from "./stats";
import type { UserData } from "./types";

/** Teclado que refleja los datos del usuario: las dos primeras entradas llevan contador. */
export function buildMenu(k: Knowledge, data: UserData, today: string): string[] {
  const [tasks, expenses, ...rest] = k.menuPersonal;
  const nTasks = pendingTasks(data).length;
  const nExpenses = monthExpenses(data, today).length;
  return [nTasks ? `${tasks} (${nTasks})` : tasks, nExpenses ? `${expenses} (${nExpenses})` : expenses, ...rest];
}
