import { useTranslations } from "next-intl";
import Mascot from "@/components/ui/Mascot";
import SectionHeader from "@/components/ui/SectionHeader";
import Reveal from "@/components/ui/Reveal";
import { TECH_GROUPS } from "@/config/tech";
import { MOTION } from "@/config/motion";

export default function Tech() {
  const t = useTranslations("Tech");
  return (
    <section id="tech" className="mx-auto max-w-shell scroll-mt-24 px-6 py-24">
      <SectionHeader title={t("title")} lead={t("lead")} />
      <div className="mt-14 grid gap-12 md:grid-cols-3">
        {TECH_GROUPS.map((g, i) => (
          <Reveal key={g.id} delay={i * MOTION.stagger}>
            <article>
              <h3 className="text-2xl font-bold tracking-tight">{t(`${g.id}.title`)}</h3>
              <p className="mt-3 leading-7 text-muted">{t(`${g.id}.text`)}</p>
              <ul className="mt-5 flex flex-wrap gap-2">
                {g.items.map((item) => (
                  <li key={item} className="rounded-full bg-surfaceStrong px-3 py-1 text-sm font-semibold">{item}</li>
                ))}
              </ul>
            </article>
          </Reveal>
        ))}
      </div>

      {/* El robocito construye: sostiene un engranaje que gira, junto a una etiqueta de código. */}
      <Reveal className="mt-10">
        <div aria-hidden className="relative mx-auto flex h-[236px] w-full max-w-md items-center justify-center">
          <span className="absolute h-52 w-52 rounded-full bg-brand-50 sm:h-56 sm:w-56" />
          <span className="absolute h-64 w-64 rounded-full border border-brand-100 sm:h-72 sm:w-72" />
          <span className="absolute left-[calc(50%-118px)] top-9 h-2.5 w-2.5 rounded-full bg-brand-600" />
          <span className="absolute right-[calc(50%-112px)] top-20 h-2 w-2 rounded-full bg-brand-400" />
          <span className="absolute bottom-9 left-[calc(50%-92px)] h-1.5 w-1.5 rounded-full bg-brand-300" />
          <span className="absolute bottom-14 right-[calc(50%-104px)] h-1.5 w-1.5 rounded-full bg-brand-600/60" />
          <Mascot pose="build" className="relative h-44 w-auto" />
          <span className="absolute left-[calc(50%-142px)] top-12 rounded-xl border border-border bg-card px-3 py-2 font-mono text-sm font-bold text-brand-700 shadow-card">
            &lt;/&gt;
          </span>
        </div>
      </Reveal>
    </section>
  );
}
