// Fuente única de verdad del precio. Rellena `price` y `currency` cuando haya precios reales.
// Mientras todos los planes tengan `price: null`, bot y landing muestran el texto pendiente.

export type PricingLocale = "es" | "en";
export type Localized = Record<PricingLocale, string>;
export type PricingPeriod = "month" | "year" | "once";
export type PricingPlan = {
  id: string;
  name: Localized;
  price: number | null; // null = pendiente de definir
  period: PricingPeriod;
  features: Record<PricingLocale, string[]>;
};

export const PRICING: {
  currency: "COP" | "USD" | "EUR";
  plans: PricingPlan[];
  pending: Localized;
  footnote: Localized;
} = {
  currency: "COP",
  plans: [
    {
      id: "nexus-life",
      name: { es: "Nexus Life", en: "Nexus Life" },
      price: null,
      period: "month",
      features: { es: [], en: [] },
    },
  ],
  pending: {
    es: "Aún no hay información de precios; la app sigue en desarrollo. Cuando lancemos, publicaremos los planes aquí.",
    en: "There's no pricing information yet; the app is still in development. We'll publish the plans here at launch.",
  },
  footnote: {
    es: "Los precios pueden cambiar antes del lanzamiento.",
    en: "Prices may change before launch.",
  },
};
