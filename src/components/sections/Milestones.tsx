import { useTranslations } from "next-intl";
import Mascot from "@/components/ui/Mascot";
import SectionHeader from "@/components/ui/SectionHeader";
import Reveal from "@/components/ui/Reveal";

type Status = "done" | "now" | "next";
const ITEMS: { id: "base" | "landing" | "bot" | "beta" | "launch"; status: Status }[] = [
  { id: "base", status: "done" },
  { id: "landing", status: "done" },
  { id: "bot", status: "now" },
  { id: "beta", status: "next" },
  { id: "launch", status: "next" },
];
const DOT: Record<Status, string> = {
  done: "bg-success",
  now: "bg-brand-500 ring-4 ring-brand-500/25",
  next: "border-2 border-border bg-surface",
};

export default function Milestones() {
  const t = useTranslations("Milestones");
  return (
    <section id="milestones" className="mx-auto max-w-shell scroll-mt-24 px-6 py-24">
      <SectionHeader title={t("title")} lead={t("lead")} />
      <div className="mt-14 grid items-center gap-12 lg:grid-cols-[minmax(0,1fr)_360px] lg:gap-16">
        {/* Es una secuencia real, por eso una lista ordenada con línea de tiempo */}
        <ol className="relative max-w-2xl border-l-2 border-border pl-8">
          {ITEMS.map((m) => (
            <li key={m.id} className="relative pb-10 last:pb-0">
              <span aria-hidden className={`absolute -left-[41px] top-1.5 h-4 w-4 rounded-full ${DOT[m.status]}`} />
              <Reveal>
                <div className="flex flex-wrap items-center gap-3">
                  <h3 className="text-xl font-bold">{t(`${m.id}.title`)}</h3>
                  <span className="rounded-full bg-surfaceStrong px-3 py-0.5 text-xs font-semibold text-muted">
                    {t(`status.${m.status}`)}
                  </span>
                </div>
                <p className="mt-1.5 leading-6 text-muted">{t(`${m.id}.text`)}</p>
              </Reveal>
            </li>
          ))}
        </ol>

        {/* El robocito planta bandera: celebra los hitos cumplidos y mira al lanzamiento. */}
        <Reveal delay={80}>
          <div aria-hidden className="relative mx-auto flex h-[260px] w-full max-w-md items-center justify-center lg:h-[380px]">
            <span className="absolute h-52 w-52 rounded-full bg-brand-50 sm:h-60 sm:w-60" />
            <span className="absolute h-64 w-64 rounded-full border border-brand-100 sm:h-72 sm:w-72 lg:h-80 lg:w-80" />
            <span className="absolute left-[calc(50%-112px)] top-9 h-2.5 w-2.5 rounded-full bg-brand-600" />
            <span className="absolute right-[calc(50%-104px)] top-20 h-2 w-2 rounded-full bg-brand-400" />
            <span className="absolute bottom-9 left-[calc(50%-86px)] h-1.5 w-1.5 rounded-full bg-brand-300" />
            <span className="absolute bottom-14 right-[calc(50%-98px)] h-1.5 w-1.5 rounded-full bg-brand-600/60" />
            <Mascot pose="flag" className="relative h-40 w-auto sm:h-44 lg:h-48" />
            <span className="absolute left-[calc(50%+72px)] top-12 grid h-10 w-10 place-items-center rounded-2xl rounded-bl-md border border-border bg-card text-brand-600 shadow-card">
              <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M3 8.5 6.2 11.7 13 5" />
              </svg>
            </span>
          </div>
        </Reveal>
      </div>
    </section>
  );
}
