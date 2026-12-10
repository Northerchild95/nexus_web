import type { CSSProperties } from "react";
import { useTranslations } from "next-intl";
import { subscribeEnabled } from "@/config/subscribe";
import { buttonStyles } from "@/components/ui/button";

const rot = (deg: number) => ({ "--r": `${deg}deg` }) as CSSProperties;

export default function Hero() {
  const t = useTranslations("Hero");
  return (
    <section id="top" className="relative flex min-h-screen flex-col items-center justify-center overflow-hidden px-6 text-center">
      <div aria-hidden className="float absolute -left-10 top-24 h-40 w-40 rounded-4xl bg-accent-aqua" style={rot(-12)} />
      <div aria-hidden className="float absolute -right-8 bottom-28 h-52 w-52 rounded-full bg-accent-rose" />
      <div aria-hidden className="float absolute bottom-20 left-[18%] h-20 w-20 rounded-3xl bg-accent-mint" style={rot(16)} />
      <p className="rise relative mb-6 rounded-full bg-card px-4 py-1.5 text-label font-semibold text-brand-700 shadow-card">
        {t("badge")}
      </p>
      <h1 className="rise relative max-w-3xl text-display font-bold" style={{ animationDelay: "60ms" }}>
        {t("title")}
      </h1>
      <p className="rise relative mt-6 max-w-xl text-body text-muted" style={{ animationDelay: "120ms" }}>{t("subtitle")}</p>
      <div className="rise relative mt-8 flex flex-wrap items-center justify-center gap-3" style={{ animationDelay: "180ms" }}>
        <a href="#demo" className={buttonStyles("primary", "lg")}>{t("demo")}</a>
        {subscribeEnabled && (
          <a href="#subscribe" className={buttonStyles("secondary", "lg")}>{t("notify")}</a>
        )}
      </div>
    </section>
  );
}
