import { useLocale, useTranslations } from "next-intl";
import type { PricingLocale } from "@/config/pricing";
import { pricingSummary } from "@/lib/pricing";
import FaqItem from "./FaqItem";
import JsonLd from "@/components/ui/JsonLd";
import SectionHeader from "@/components/ui/SectionHeader";
import { buildFaqJsonLd } from "@/lib/seo/jsonld";

const IDS = ["what", "available", "price", "platforms", "bot", "languages"] as const;

export default function Faq() {
  const t = useTranslations("Faq");
  const locale = useLocale() as PricingLocale;
  // El precio se lee de la misma configuración que el bot: nunca dos versiones distintas.
  const items = IDS.map((id) => ({ id, q: t(`${id}.q`), a: id === "price" ? pricingSummary(locale) : t(`${id}.a`) }));
  return (
    <section id="faq" className="mx-auto max-w-shell scroll-mt-24 px-6 py-24">
      <div className="grid gap-10 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.15fr)] lg:gap-16">
        {/* En escritorio el título acompaña la lectura del acordeón. */}
        <div className="lg:sticky lg:top-24 lg:self-start">
          <SectionHeader title={t("title")} lead={t("lead")} />
          <JsonLd data={buildFaqJsonLd(items.map(({ q, a }) => ({ q, a })))} />
        </div>
        <div className="divide-y divide-border rounded-panel border border-border bg-card px-5 shadow-card">
          {items.map((i) => (
            <FaqItem key={i.id} id={`faq-${i.id}`} question={i.q} answer={i.a} />
          ))}
        </div>
      </div>
    </section>
  );
}
