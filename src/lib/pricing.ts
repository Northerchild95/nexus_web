import { PRICING, type PricingLocale, type PricingPeriod, type PricingPlan } from "@/config/pricing";

const NUMBER_LOCALE = { COP: "es-CO", USD: "en-US", EUR: "es-ES" } as const;

const PERIOD: Record<PricingPeriod, Record<PricingLocale, string>> = {
  month: { es: "mes", en: "month" },
  year: { es: "año", en: "year" },
  once: { es: "pago único", en: "one-time" },
};

export function formatPrice(amount: number, locale: PricingLocale): string {
  return new Intl.NumberFormat(NUMBER_LOCALE[PRICING.currency], {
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
