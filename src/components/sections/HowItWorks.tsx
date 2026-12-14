import { useTranslations } from "next-intl";
import Reveal from "@/components/ui/Reveal";
import SectionHeader from "@/components/ui/SectionHeader";
import StepScene from "./StepScene";

const STEPS = ["capture", "focus", "review"] as const;

export default function HowItWorks() {
  const t = useTranslations("HowItWorks");
  return (
    <section id="how" className="mx-auto max-w-shell scroll-mt-24 px-6 py-24">
      <SectionHeader title={t("title")} lead={t("lead")} />
      {/* Es una secuencia, por eso la lista es ordenada y lleva numeración */}
      <ol className="mt-12 grid gap-5 md:grid-cols-3">
        {STEPS.map((s, i) => (
          <li key={s}>
            <Reveal delay={i * 70} className="h-full">
              <article className="flex h-full flex-col rounded-panel border border-border bg-card p-4 shadow-card transition-colors duration-200 hover:border-brand-200">
                <div className="mb-4 flex items-center gap-3">
                  <span className="text-eyebrow font-semibold text-brand-700">0{i + 1}</span>
                  <span aria-hidden className="h-px flex-1 bg-border" />
                </div>
                <StepScene step={s} />
                <h3 className="mt-5 text-title font-bold tracking-tight">{t(`${s}.title`)}</h3>
                <p className="mt-2 text-label leading-6 text-muted">{t(`${s}.text`)}</p>
              </article>
            </Reveal>
          </li>
        ))}
      </ol>
    </section>
  );
}
