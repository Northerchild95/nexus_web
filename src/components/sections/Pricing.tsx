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
      <div className="mx-auto max-w-6xl px-6 py-24">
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
                  className={`flex h-full flex-col rounded-panel border bg-card p-6 shadow-card ${
                    featured ? "border-brand-600 ring-1 ring-brand-600" : "border-border"
                  }`}
                >
                {featured && (
                  <p className="mb-4 inline-flex w-fit rounded-full bg-brand-600 px-3 py-1 text-label font-semibold text-white">
                    {t("popular")}
                  </p>
                )}
                <h3 className="text-xl font-bold">{plan.name[locale]}</h3>
                <p className="mt-3 text-3xl font-bold">
                  {plan.price === null ? t("soon") : formatPrice(plan.price, locale)}
                  {plan.price !== null && (
                    <span className="ml-1 text-label font-normal text-muted">/ {t(`period.${plan.period}`)}</span>
                  )}
                </p>
                <ul className="mt-6 flex-1 divide-y divide-border border-y border-border">
                  {plan.features[locale].map((feature) => (
                    <li key={feature} className="py-3 text-body">{feature}</li>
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
