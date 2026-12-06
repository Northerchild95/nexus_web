import {
  CATEGORIES, DIGEST_FREQUENCIES, GUIDE_KEYS, TONES,
  type Action, type Category, type DigestFrequency, type GuideKey, type Period, type Tone,
} from "./types";

const str = (v: unknown, max = 120) =>
  typeof v === "string" && v.trim() ? v.trim().slice(0, max) : null;
const date = (v: unknown) =>
  typeof v === "string" && /^\d{4}-\d{2}-\d{2}$/.test(v) && !Number.isNaN(Date.parse(v)) ? v : undefined;
const category = (v: unknown): Category =>
  CATEGORIES.includes(v as Category) ? (v as Category) : "other";
const period = (v: unknown): Period => (v === "today" || v === "week" ? v : "month");
/** Zona IANA: la valida Intl, así no se guarda un texto inventado por el LLM. */
const timezone = (v: unknown): string | undefined => {
  if (typeof v !== "string" || !v.trim() || v.length > 64) return undefined;
  try {
    new Intl.DateTimeFormat("en-US", { timeZone: v }).resolvedOptions();
    return v.trim();
  } catch {
    return undefined;
  }
};

export function validateAction(raw: unknown): Action | null {
  if (!raw || typeof raw !== "object") return null;
  const o = raw as Record<string, unknown>;
  switch (o.action) {
    case "add_expense": {
      const amount = Number(o.amount);
      if (!Number.isFinite(amount) || amount <= 0 || amount > 1e10) return null;
      return { action: "add_expense", amount: Math.round(amount), category: category(o.category), note: str(o.note) ?? "", date: date(o.date) };
    }
    case "add_task": {
      const title = str(o.title);
      if (!title) return null;
      const p = o.priority;
      return { action: "add_task", title, due: date(o.due), priority: p === "high" || p === "low" ? p : "medium" };
    }
    case "complete_task": {
      const match = str(o.match);
      return match ? { action: "complete_task", match } : null;
    }
    case "list_tasks":
      return { action: "list_tasks" };
    case "add_habit": {
      const habit = str(o.habit, 60);
      return habit ? { action: "add_habit", habit, date: date(o.date) } : null;
    }
    case "query_expenses":
      return { action: "query_expenses", period: period(o.period), category: o.category ? category(o.category) : undefined };
    case "query_habits":
      return { action: "query_habits", period: period(o.period), habit: str(o.habit, 60) ?? undefined };
    case "set_name": {
      const name = str(o.name, 40)?.replace(/\s+/g, " ").trim();
      return name ? { action: "set_name", name } : null;
    }
    case "set_locale":
      return o.locale === "es" || o.locale === "en" ? { action: "set_locale", locale: o.locale } : null;
    case "set_tone":
      return TONES.includes(o.tone as Tone) ? { action: "set_tone", tone: o.tone as Tone } : null;
    case "set_digest":
      return DIGEST_FREQUENCIES.includes(o.frequency as DigestFrequency)
        ? { action: "set_digest", frequency: o.frequency as DigestFrequency }
        : null;
    case "set_timezone": {
      const tz = timezone(o.timezone);
      return tz ? { action: "set_timezone", timezone: tz } : null;
    }
    case "undo":
      return { action: "undo" };
    case "my_profile":
      return { action: "my_profile" };
    case "pricing":
      return { action: "pricing" };
    case "link_start":
      return { action: "link_start" };
    case "unlink_all":
      return { action: "unlink_all" };
    case "guide":
      return GUIDE_KEYS.includes(o.key as GuideKey) ? { action: "guide", key: o.key as GuideKey } : null;
    case "faq":
      return { action: "faq" };
    case "unsupported":
      return { action: "unsupported" };
    default:
      return null;
  }
}
