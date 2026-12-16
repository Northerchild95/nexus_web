import { PRICING, type PricingLocale, type PricingPeriod, type PricingPlan } from "@/config/pricing";

const NUMBER_LOCALE: Record<typeof PRICING.currency, Record<PricingLocale, string>> = {
  COP: { es: "es-CO", en: "en-US" },
  USD: { es: "es-CO", en: "en-US" },
  EUR: { es: "es-ES", en: "en-IE" },
};

const PERIOD: Record<PricingPeriod, Record<PricingLocale, string>> = {
  month: { es: "mes", en: "month" },
  year: { es: "año", en: "year" },
  once: { es: "pago único", en: "one-time" },
};

/** El formato sigue el idioma de la página: 29.000 COP en español, COP 29,000 en inglés. */
export function formatPrice(amount: number, locale: PricingLocale = "es"): string {
  return new Intl.NumberFormat(NUMBER_LOCALE[PRICING.currency][locale], {
    style: "currency",
    currency: PRICING.currency,
    maximumFractionDigits: 0,
  }).format(amount);
}

export function hasPrices(): boolean {
  return PRICING.plans.some((p) => p.price !== null);
}

/** Texto único para bot y landing: pendiente mientras no haya precios publicados. */
export function pricingSummary(locale: PricingLocale): string {
  const plans = PRICING.plans.filter((p): p is PricingPlan & { price: number } => p.price !== null);
  if (!plans.length) return PRICING.pending[locale];

  const lines = plans.map((p) => {
    const head = `- ${p.name[locale]}: ${formatPrice(p.price, locale)} / ${PERIOD[p.period][locale]}`;
    return [head, ...p.features[locale].slice(0, 4).map((f) => `  - ${f}`)].join("\n");
  });
  return [locale === "es" ? "Planes disponibles:" : "Available plans:", ...lines, PRICING.footnote[locale]].join("\n");
}

/** Versión de una línea para superficies decorativas (la tarjeta del bot), no para respuestas reales. */
export function pricingOneLiner(locale: PricingLocale): string {
  const plans = PRICING.plans.filter((p): p is PricingPlan & { price: number } => p.price !== null);
  if (!plans.length) return PRICING.pending[locale];
  return plans
    .map((p) =>
      p.price === 0
        ? p.name[locale]
        : `${p.name[locale]} ${formatPrice(p.price, locale)}/${PERIOD[p.period][locale]}`,
    )
    .join(" · ");
}
