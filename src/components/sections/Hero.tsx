import { useTranslations } from "next-intl";
import { telegramChannel } from "@/config/contact";
import { linkAttrs } from "@/lib/contact";
import { buttonStyles } from "@/components/ui/button";
import HeroPreview from "./HeroPreview";

export default function Hero() {
  const t = useTranslations("Hero");
  const assistant = telegramChannel
    ? { href: telegramChannel.href, ...linkAttrs(telegramChannel) }
    : { href: "#bot" };

  return (
    <section id="top" className="relative isolate overflow-hidden">
      <div aria-hidden className="hero-glow pointer-events-none absolute inset-0 -z-10" />
      <div aria-hidden className="hero-grid pointer-events-none absolute inset-0 -z-10 opacity-60" />

      <div className="mx-auto grid min-h-[calc(100svh-4rem)] max-w-shell items-center gap-14 px-6 pb-20 pt-28 lg:grid-cols-[1.05fr_0.95fr] lg:gap-16 lg:pb-24 lg:pt-32">
        <div className="text-center lg:text-left">
          <p className="rise inline-flex items-center gap-2 text-eyebrow font-semibold uppercase text-brand-700">
            <span aria-hidden className="h-1.5 w-1.5 rounded-full bg-brand-600" />
            {t("eyebrow")}
          </p>
          <h1 className="rise mt-5 max-w-3xl text-display font-bold text-balance" style={{ animationDelay: "60ms" }}>
            {t("title")}
          </h1>
          <p className="rise mx-auto mt-6 max-w-xl text-subtitle text-muted text-balance lg:mx-0" style={{ animationDelay: "120ms" }}>
            {t("subtitle")}
          </p>
          <div
            className="rise mt-9 flex flex-col items-center gap-3 sm:flex-row sm:justify-center lg:justify-start"
            style={{ animationDelay: "180ms" }}
          >
            <a {...assistant} className={buttonStyles("primary", "lg")}>
              {t("assistant")}
            </a>
            <a href="#demo" className={buttonStyles("secondary", "lg")}>
              <svg width="12" height="14" viewBox="0 0 12 14" fill="currentColor" aria-hidden>
                <path d="M1 1.5v11a.5.5 0 0 0 .8.4l8.6-5.5a.5.5 0 0 0 0-.8L1.8 1.1A.5.5 0 0 0 1 1.5z" />
              </svg>
              {t("demo")}
            </a>
          </div>
          {telegramChannel && (
            <p className="rise mt-4 text-label text-muted" style={{ animationDelay: "240ms" }}>
              {t("assistantNote")}
            </p>
          )}
        </div>

        <HeroPreview />
      </div>
    </section>
  );
}
