import { useLocale, useTranslations } from "next-intl";
import { KNOWLEDGE, type BotLocale } from "@/bot/domain/knowledge";
import { telegramChannel } from "@/config/contact";
import { buttonStyles } from "@/components/ui/button";
import { pricingSummary } from "@/lib/pricing";

// El primer mensaje sale de la FAQ real; el de precio, de la misma configuración que /precio.
const Q1_FAQ = 0; // "qué es"

function Bubble({ from, children }: { from: "user" | "bot"; children: React.ReactNode }) {
  const mine = from === "user";
  return (
    <p className={`max-w-[85%] whitespace-pre-line rounded-2xl px-4 py-2.5 text-label ${
      mine ? "ml-auto bg-brand-600 text-white" : "bg-surfaceStrong"}`}>
      {children}
    </p>
  );
}

export default function BotSection() {
  const t = useTranslations("Bot");
  const locale = useLocale() as BotLocale;
  const faqs = KNOWLEDGE[locale].faqs;

  return (
    <section id="bot" className="mx-auto grid max-w-6xl scroll-mt-24 items-center gap-12 px-6 py-24 md:grid-cols-2">
      <div>
        <h2 className="text-heading font-bold">{t("title")}</h2>
        <p className="mt-4 text-body text-muted">{t("lead")}</p>
        {telegramChannel ? (
          <a href={telegramChannel.href} target="_blank" rel="noopener noreferrer"
            className={`mt-8 ${buttonStyles("primary", "lg")}`}>
            {t("cta")}
          </a>
        ) : (
          <span className={`mt-8 ${buttonStyles("secondary", "lg")}`}>
            {t("soon")}
          </span>
        )}
      </div>
      <div aria-hidden className="space-y-3 rounded-4xl bg-card p-6 shadow-card">
        <Bubble from="user">{t("q1")}</Bubble>
        <Bubble from="bot">{faqs[Q1_FAQ].answer}</Bubble>
        <Bubble from="user">{t("q2")}</Bubble>
        <Bubble from="bot">{pricingSummary(locale)}</Bubble>
      </div>
    </section>
  );
}
