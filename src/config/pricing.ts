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
  highlight?: boolean; // un solo plan destacado en la landing
};

export const PRICING: {
  currency: "COP" | "USD" | "EUR";
  plans: PricingPlan[];
  pending: Localized;
  footnote: Localized;
} = {
  currency: "COP",
  // Planes de ejemplo para aprender el flujo. Sustituir por precios reales antes de publicar.
  plans: [
    {
      id: "free",
      name: { es: "Gratis", en: "Free" },
      price: 0,
      period: "month",
      features: {
        es: ["Modo foco básico", "Tareas ilimitadas", "3 hábitos"],
        en: ["Basic focus mode", "Unlimited tasks", "3 habits"],
      },
    },
    {
      id: "pro",
      name: { es: "Pro", en: "Pro" },
      price: 29000,
      period: "month",
      highlight: true,
      features: {
        es: ["Modo foco con sonidos", "Hábitos con rachas", "Gastos por categoría", "Resumen semanal"],
        en: ["Focus mode with sounds", "Habit streaks", "Spending by category", "Weekly summary"],
      },
    },
    {
      id: "life",
      name: { es: "Life", en: "Life" },
      price: 59000,
      period: "month",
      features: {
        es: ["Todo lo de Pro", "Tendencias y logros", "Resumen proactivo en Telegram", "Soporte prioritario"],
        en: ["Everything in Pro", "Trends and achievements", "Proactive Telegram digest", "Priority support"],
      },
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
