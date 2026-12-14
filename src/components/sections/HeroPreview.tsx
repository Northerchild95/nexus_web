import { useTranslations } from "next-intl";
import Phone from "@/components/ui/Phone";

const TASKS = [
  { key: "invoice", priority: "high", done: true },
  { key: "design", priority: "medium", done: false },
  { key: "gift", priority: "low", done: false },
] as const;

const HABIT_DAYS = [1, 1, 1, 0, 1, 1, 0] as const;

/** Composición decorativa del Hero: teléfono con el día resumido y dos tarjetas neutras. */
export default function HeroPreview() {
  const t = useTranslations("Hero.preview");
  const focus = useTranslations("Ui.focus");
  const tasks = useTranslations("Ui.tasks");
  const habits = useTranslations("Ui.habits");

  return (
    <div aria-hidden="true" className="rise relative mx-auto w-fit" style={{ animationDelay: "200ms" }}>
      <div className="absolute left-1/2 top-1/2 -z-10 h-[460px] w-[460px] -translate-x-1/2 -translate-y-1/2 rounded-full bg-brand-100/70 blur-3xl" />

      <Phone size="hero">
        <div className="flex h-full flex-col">
          <div className="flex items-center justify-between px-1 text-[10px] font-semibold text-muted">
            <span>9:41</span>
            <span className="flex items-center gap-1">
              <svg width="12" height="10" viewBox="0 0 12 10" fill="currentColor">
                <rect x="0" y="6" width="2" height="4" rx="0.5" />
                <rect x="3" y="4" width="2" height="6" rx="0.5" />
                <rect x="6" y="2" width="2" height="8" rx="0.5" />
                <rect x="9" y="0" width="2" height="10" rx="0.5" />
              </svg>
              <svg width="12" height="10" viewBox="0 0 12 10" fill="none" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round">
                <path d="M1.5 4.5a6.5 6.5 0 0 1 9 0M3.5 6.5a3.8 3.8 0 0 1 5 0M6 8.5h.01" />
              </svg>
              <svg width="16" height="9" viewBox="0 0 16 9" fill="none" stroke="currentColor" strokeWidth="1.2">
                <rect x="0.6" y="0.6" width="12.8" height="7.8" rx="2" />
                <path d="M15 3.5v2" strokeLinecap="round" />
                <rect x="2" y="2" width="8" height="5" rx="1" fill="currentColor" stroke="none" />
              </svg>
            </span>
          </div>

          <div className="mt-4">
            <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-brand-700">{t("today")}</p>
            <p className="mt-1 text-lg font-bold tracking-tight">{t("greeting")}</p>
          </div>

          <div className="mt-4 rounded-2xl bg-brand-600 p-4 text-white shadow-lift">
            <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-white/75">{focus("label")}</p>
            <div className="mt-2 flex items-end justify-between gap-3">
              <div className="min-w-0">
                <p className="truncate text-[13px] font-semibold">{focus("task")}</p>
                <p className="mt-1 text-[28px] font-bold leading-none tabular-nums">25:00</p>
              </div>
              <span className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-white/15 ring-1 ring-white/30">
                <svg width="12" height="14" viewBox="0 0 12 14" fill="currentColor">
                  <path d="M1 1.5v11a.5.5 0 0 0 .8.4l8.6-5.5a.5.5 0 0 0 0-.8L1.8 1.1A.5.5 0 0 0 1 1.5z" />
                </svg>
              </span>
            </div>
          </div>

          <div className="mt-4">
            <div className="flex items-center justify-between">
              <p className="text-[12px] font-bold">{t("tasks")}</p>
              <span className="rounded-full bg-surfaceStrong px-2 py-0.5 text-[9px] font-semibold text-muted">3</span>
            </div>
            <div className="mt-2 space-y-1.5">
              {TASKS.map((task) => (
                <div key={task.key} className="flex items-center gap-2 rounded-xl border border-border/70 bg-card px-2.5 py-2">
                  <span
                    className={`grid h-4 w-4 shrink-0 place-items-center rounded-[5px] border ${
                      task.done ? "border-brand-600 bg-brand-600 text-white" : "border-border bg-card"
                    }`}
                  >
                    {task.done && (
                      <svg width="9" height="9" viewBox="0 0 10 10" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                        <path d="M1.5 5.2 4 7.6 8.5 2.4" />
                      </svg>
                    )}
                  </span>
                  <span className={`min-w-0 flex-1 truncate text-[11px] font-semibold ${task.done ? "text-muted" : ""}`}>
                    {tasks(task.key)}
                  </span>
                  <span
                    className={`rounded-full px-1.5 py-0.5 text-[8px] font-semibold ${
                      task.priority === "high" ? "bg-brand-50 text-brand-700" : "bg-surfaceStrong text-muted"
                    }`}
                  >
                    {tasks(task.priority)}
                  </span>
                </div>
              ))}
            </div>
          </div>

          <div className="mt-4 rounded-2xl border border-border/70 bg-card p-3 shadow-card">
            <div className="flex items-center justify-between">
              <p className="text-[10px] font-semibold uppercase tracking-[0.12em] text-muted">{t("habits")}</p>
              <span className="text-[9px] font-semibold text-brand-700">5/7</span>
            </div>
            <div className="mt-2 flex items-center justify-between gap-3">
              <span className="text-[11px] font-semibold">{habits("read")}</span>
              <span className="flex gap-1">
                {HABIT_DAYS.map((day, index) => (
                  <span key={index} className={`h-2.5 w-2.5 rounded-full ${day ? "bg-brand-600" : "bg-surfaceStrong"}`} />
                ))}
              </span>
            </div>
          </div>

          <div className="mt-auto flex items-center justify-around border-t border-border pt-3 text-muted/70">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" className="text-brand-600">
              <path d="M4 10.5 12 4l8 6.5V20H4z" />
            </svg>
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round">
              <path d="M5 6h14M5 12h14M5 18h9" />
            </svg>
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
              <path d="M4 12.5 8 17 20 5" />
            </svg>
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round">
              <path d="M5 19V5m0 14h14M9 15v-4m4 4V9m4 6V7" />
            </svg>
          </div>
        </div>
      </Phone>

      <div className="absolute -right-16 -top-6 hidden w-44 rounded-card border border-border bg-card p-4 shadow-card sm:block xl:-right-20">
        <p className="text-eyebrow font-semibold uppercase text-muted">{t("today")}</p>
        <p className="mt-2 text-title font-bold">{t("tasksLeft", { count: 3 })}</p>
        <div className="mt-3 h-1.5 rounded-full bg-surfaceStrong">
          <div className="h-1.5 w-2/3 rounded-full bg-brand-600" />
        </div>
        <p className="mt-2 text-label text-muted">{t("tasksDone", { count: 2 })}</p>
      </div>

      <div className="absolute -bottom-6 -left-10 hidden w-44 rounded-card border border-border bg-card p-4 shadow-card sm:block">
        <div className="flex items-center justify-between">
          <p className="text-eyebrow font-semibold uppercase text-muted">{t("habits")}</p>
          <span className="text-[10px] font-semibold text-brand-700">5/7</span>
        </div>
        <div className="mt-3 flex gap-1.5">
          {HABIT_DAYS.map((day, index) => (
            <span key={index} className={`h-2.5 flex-1 rounded-full ${day ? "bg-brand-600" : "bg-surfaceStrong"}`} />
          ))}
        </div>
        <p className="mt-2 text-label font-semibold">{t("streak")}</p>
      </div>
    </div>
  );
}
