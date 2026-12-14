import { useLocale, useTranslations } from "next-intl";
import type { PricingLocale } from "@/config/pricing";
import { PRICING } from "@/config/pricing";
import { telegramChannel } from "@/config/contact";
import { linkAttrs } from "@/lib/contact";
import { formatPrice } from "@/lib/pricing";
import { buttonStyles } from "@/components/ui/button";
import Reveal from "@/components/ui/Reveal";
import { MOTION } from "@/config/motion";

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
                <div className="mb-4 flex h-7 items-center">
                  {featured && (
                    <p className="inline-flex rounded-full bg-brand-600 px-3 py-1 text-label font-semibold text-white">
                      {t("popular")}
                    </p>
                  )}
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
