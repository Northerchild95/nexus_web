import { useLocale, useTranslations } from "next-intl";
import type { PricingLocale } from "@/config/pricing";
import { pricingSummary } from "@/lib/pricing";
import FaqItem from "./FaqItem";
import JsonLd from "@/components/ui/JsonLd";
import Mascot from "@/components/ui/Mascot";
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
        {/* Título y robot suben con la página, sin quedarse pegados bajo el header. */}
        <div>
          <SectionHeader title={t("title")} lead={t("lead")} />
          {/* El robocito piensa: ocupa el hueco bajo el título en escritorio. */}
          <div aria-hidden className="relative mt-10 hidden h-[300px] items-center justify-center lg:flex">
            <span className="absolute h-60 w-60 rounded-full bg-brand-50" />
            <span className="absolute h-72 w-72 rounded-full border border-brand-100" />
            <span className="absolute left-[calc(50%+64px)] top-11 grid h-11 w-11 place-items-center rounded-2xl rounded-bl-md border border-border bg-card text-title font-bold text-brand-700 shadow-card">?</span>
            <span className="absolute left-[calc(50%-106px)] top-24 grid h-8 w-8 place-items-center rounded-xl rounded-br-md bg-brand-600 text-label font-bold text-white shadow-card">?</span>
            <span className="absolute bottom-12 left-[calc(50%+100px)] h-2.5 w-2.5 rounded-full bg-brand-400" />
            <span className="absolute bottom-20 left-[calc(50%-88px)] h-2 w-2 rounded-full bg-brand-300" />
            <span className="absolute left-[calc(50%-122px)] top-12 h-1.5 w-1.5 rounded-full bg-brand-600/60" />
            <Mascot pose="think" className="relative h-44 w-auto" />
          </div>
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
