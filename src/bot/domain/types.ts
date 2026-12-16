import type { BotLocale } from "./knowledge";

export const CATEGORIES = ["food", "transport", "leisure", "health", "other"] as const;
export type Category = (typeof CATEGORIES)[number];
export type Period = "today" | "week" | "month";
export type Priority = "high" | "medium" | "low";
export const TONES = ["cercano", "directo", "motivador"] as const;
export type Tone = (typeof TONES)[number];
export const DIGEST_FREQUENCIES = ["off", "daily", "weekly"] as const;
export type DigestFrequency = (typeof DIGEST_FREQUENCIES)[number];
export const GUIDE_KEYS = ["focus", "tasks", "habits", "finance", "digest", "link"] as const;
export type GuideKey = (typeof GUIDE_KEYS)[number];
export const DEFAULT_TIMEZONE = "America/Bogota";
export type ExportFormat = "all" | "csv" | "pdf";

export type Expense = { id: string; amount: number; category: Category; note: string; date: string };
export type Task = { id: string; title: string; due?: string; priority: Priority; done: boolean };
export type HabitLog = { habit: string; date: string };
/** Preferencias del usuario. Opcional para no romper los datos ya guardados en Redis. */
export type Profile = {
  name?: string;
  locale?: BotLocale;
  tone?: Tone;
  digest?: DigestFrequency;
  timezone?: string;
};
/** Entrada reversible de la última acción: evita guardar copias completas de los datos. */
export type UndoEntry =
  | { kind: "expense"; id: string }
  | { kind: "task"; id: string }
  | { kind: "habit"; index: number }
  | { kind: "complete"; id: string }
  | { kind: "name"; previous?: string }
  | { kind: "locale"; previous?: BotLocale }
  | { kind: "tone"; previous?: Tone }
  | { kind: "digest"; previous?: DigestFrequency }
  | { kind: "timezone"; previous?: string };
export type UserData = {
  expenses: Expense[];
  tasks: Task[];
  habits: HabitLog[];
  lastUpdate: number;
  profile?: Profile;
  undo?: UndoEntry[];
};
export const emptyUserData = (): UserData => ({ expenses: [], tasks: [], habits: [], lastUpdate: 0, undo: [] });

export type Action =
  | { action: "add_expense"; amount: number; category: Category; note: string; date?: string }
  | { action: "add_task"; title: string; due?: string; priority: Priority }
  | { action: "complete_task"; match: string }
  | { action: "list_tasks" }
  | { action: "add_habit"; habit: string; date?: string }
  | { action: "query_expenses"; period: Period; category?: Category }
  | { action: "query_habits"; period: Period; habit?: string }
  | { action: "set_name"; name: string }
  | { action: "set_locale"; locale: BotLocale }
  | { action: "set_tone"; tone: Tone }
  | { action: "set_digest"; frequency: DigestFrequency }
  | { action: "set_timezone"; timezone: string }
  | { action: "undo" }
  | { action: "my_profile" }
  | { action: "pricing" }
  | { action: "link_start" }
  | { action: "unlink_all" }
  | { action: "export_expenses"; format: ExportFormat }
  | { action: "guide"; key: GuideKey }
  | { action: "faq" }
  | { action: "unsupported" };
