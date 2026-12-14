import { useLocale, useTranslations } from "next-intl";
import { KNOWLEDGE, type BotLocale } from "@/bot/domain/knowledge";
import { telegramChannel } from "@/config/contact";
import Mascot from "@/components/ui/Mascot";
import { bubbleClass } from "@/components/chat/bubble";
import { buttonStyles } from "@/components/ui/button";
import { pricingOneLiner } from "@/lib/pricing";

// El primer mensaje sale de la FAQ real; el de precio, de la misma configuración que /precio.
const Q1_FAQ = 0; // "qué es"

export default function BotSection() {
  const t = useTranslations("Bot");
  const chat = useTranslations("Chat");
  const locale = useLocale() as BotLocale;
  const faqs = KNOWLEDGE[locale].faqs;

  return (
    <section id="bot" className="mx-auto grid max-w-shell scroll-mt-24 items-center gap-12 px-6 py-24 md:grid-cols-2">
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
      <div aria-hidden className="rounded-4xl bg-card p-6 shadow-card">
        <div className="mb-4 flex items-center gap-3 border-b border-border pb-4">
          <span className="grid h-9 w-9 place-items-center rounded-full bg-surfaceStrong">
            <Mascot pose="wave" className="h-6 w-6" />
          </span>
          <p className="text-label font-semibold">Nexus Life</p>
          <span className="ml-auto h-2 w-2 rounded-full bg-success" />
        </div>
        <div className="space-y-3">
          <p className={bubbleClass("user")}>{t("q1")}</p>
          <p className={bubbleClass("bot")}>{faqs[Q1_FAQ].answer}</p>
          <p className={bubbleClass("user")}>{t("q2")}</p>
          <p className={bubbleClass("bot")}>{pricingOneLiner(locale)}</p>
        </div>
        {/* Compositor de muestra: la tarjeta anticipa el widget real. */}
        <div className="mt-4 flex items-center gap-2 rounded-2xl border border-border bg-surfaceSoft p-1.5 pl-4">
          <p className="min-w-0 flex-1 truncate text-label text-muted">{chat("placeholder")}</p>
          <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-brand-600 text-white">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"
              strokeLinecap="round" strokeLinejoin="round" aria-hidden>
              <path d="M12 19V5M6 11l6-6 6 6" />
            </svg>
          </span>
        </div>
      </div>
    </section>
  );
}
