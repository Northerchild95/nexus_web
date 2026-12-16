import { useLocale, useTranslations } from "next-intl";
import type { PricingLocale } from "@/config/pricing";
import { PRICING } from "@/config/pricing";
import { telegramChannel } from "@/config/contact";
import { linkAttrs } from "@/lib/contact";
import { formatPrice } from "@/lib/pricing";
import { buttonStyles } from "@/components/ui/button";
import Mascot from "@/components/ui/Mascot";
import Reveal from "@/components/ui/Reveal";
import { MOTION } from "@/config/motion";

/** Mascota de cada plan: más protagonista y adornada a medida que sube el nivel. */
function PlanMascot({ id }: { id: string }) {
  if (id === "free") {
    return (
      <span className="grid h-16 w-16 place-items-center rounded-full border border-border bg-surfaceStrong">
        <Mascot tone="neutral" className="h-11 w-auto" />
      </span>
    );
  }
  if (id === "pro") {
    return (
      <span className="grid h-[72px] w-[72px] place-items-center rounded-full border border-brand-200 bg-brand-50 shadow-card">
        <Mascot pose="wave" className="h-14 w-auto" />
      </span>
    );
  }
  if (id === "life") {
    return (
      <span className="relative grid h-[88px] w-[88px] place-items-center">
        <span className="absolute inset-0 rounded-full bg-gradient-to-br from-brand-100 via-brand-50 to-surfaceStrong ring-1 ring-brand-200" />
        <span className="absolute -inset-2 rounded-full border border-brand-200/70" />
        <span className="absolute -left-1 top-1.5 h-2 w-2 rounded-full bg-brand-500" />
        <span className="absolute -right-0.5 top-5 h-1.5 w-1.5 rounded-full bg-brand-300" />
        <span className="absolute bottom-2 -right-1.5 h-2.5 w-2.5 rounded-full bg-brand-100" />
        <span className="absolute bottom-6 -left-2 h-1.5 w-1.5 rounded-full bg-brand-300" />
        <Mascot pose="celebrate" crown className="relative h-16 w-auto" />
      </span>
    );
  }
  return <Mascot pose="wave" className="h-14 w-auto" />;
}

/** Los planes salen de la misma configuración que el bot (/precio) y la FAQ. */
export default function Pricing() {
  const t = useTranslations("Pricing");
  const locale = useLocale() as PricingLocale;

  return (
    <section id="pricing" className="scroll-mt-24 border-y border-border bg-surfaceSoft">
      <div className="mx-auto max-w-shell px-6 py-24">
        <Reveal className="max-w-2xl">
          <h2 className="text-heading font-bold">{t("title")}</h2>
          <p className="mt-4 text-body text-muted">{t("lead")}</p>
        </Reveal>

        <div className="mt-12 grid gap-6 md:grid-cols-3">
          {PRICING.plans.map((plan, i) => {
            const featured = plan.highlight === true;
            return (
              <Reveal key={plan.id} delay={i * MOTION.stagger} className="h-full">
                <article
                  className={`flex h-full flex-col rounded-panel border bg-card p-6 ${
                    featured ? "border-brand-600 shadow-lift" : "border-border shadow-card"
                  }`}
                >
                <div className="mb-3 flex h-24 items-start justify-between gap-4">
                  <div className="flex h-7 items-center">
                    {featured && (
                      <p className="inline-flex rounded-full bg-brand-600 px-3 py-1 text-label font-semibold text-white">
                        {t("popular")}
                      </p>
                    )}
                  </div>
                  <div className="self-end">
                    <PlanMascot id={plan.id} />
                  </div>
                </div>
                <h3 className="text-title font-bold">{plan.name[locale]}</h3>
                <p className="mt-3 text-[2rem] font-bold leading-none tabular-nums">
                  {plan.price === null ? t("soon") : formatPrice(plan.price, locale)}
                  {plan.price !== null && (
                    <span className="ml-1 text-label font-normal text-muted">/ {t(`period.${plan.period}`)}</span>
                  )}
                </p>
                <ul className="mt-6 flex-1 divide-y divide-border border-y border-border">
                  {plan.features[locale].map((feature) => (
                    <li key={feature} className="flex items-start gap-3 py-3 text-body">
                      <svg
                        aria-hidden
                        width="14"
                        height="14"
                        viewBox="0 0 16 16"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="2"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        className="mt-1 shrink-0 text-brand-600"
                      >
                        <path d="M3 8.5 6.2 11.7 13 5" />
                      </svg>
                      <span>{feature}</span>
                    </li>
                  ))}
                </ul>
                {telegramChannel ? (
                  <a
                    {...linkAttrs(telegramChannel)}
                    href={telegramChannel.href}
                    className={`mt-6 ${buttonStyles(featured ? "primary" : "secondary")}`}
                  >
                    {t("cta")}
                  </a>
                ) : (
                  <span className={`mt-6 ${buttonStyles("secondary")}`}>
                    {t("soon")}
                  </span>
                )}
                </article>
              </Reveal>
            );
          })}
        </div>

        <p className="mt-8 text-label text-muted">{PRICING.footnote[locale]}</p>
      </div>
    </section>
  );
}
