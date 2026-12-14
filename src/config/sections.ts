export type SectionId = "demo" | "subscribe" | "how" | "features" | "pricing" | "about" | "tech" | "milestones" | "opinions" | "faq" | "privacy" | "contact";
type FooterColumn = "product" | "project" | null;

/** Fuente única de las anclas: el Header y el Footer se generan desde aquí. */
export const SECTIONS: readonly { id: SectionId; nav: boolean; column: FooterColumn }[] = [
  { id: "demo", nav: false, column: "product" },
  { id: "how", nav: false, column: "product" },
  { id: "features", nav: true, column: "product" },
  { id: "pricing", nav: true, column: "product" },
  { id: "opinions", nav: false, column: "product" },
  { id: "subscribe", nav: false, column: "product" },
  { id: "faq", nav: true, column: "product" },
  { id: "about", nav: true, column: "project" },
  { id: "tech", nav: false, column: "project" },
  { id: "milestones", nav: true, column: "project" },
  { id: "privacy", nav: false, column: "project" },
  { id: "contact", nav: true, column: null },
];

export type Features = { contact: boolean; subscribe: boolean; opinions: boolean };

/** Secciones opcionales (contacto, suscripción, opiniones) solo existen si están configuradas. */
export const visibleSections = (f: Features) =>
  SECTIONS.filter(
    (s) =>
      (s.id !== "contact" || f.contact) &&
      (s.id !== "subscribe" || f.subscribe) &&
      (s.id !== "opinions" || f.opinions),
  );
