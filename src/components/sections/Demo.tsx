"use client";

import { useRef } from "react";
import { useLocale, useTranslations } from "next-intl";
import Reveal from "@/components/ui/Reveal";
import SectionHeader from "@/components/ui/SectionHeader";

/**
 * Demo grabada de la web real (scripts/record-demo.mjs), una por idioma.
 * Sin autoplay ni precarga: el póster pesa poco y el vídeo solo se descarga al pulsar play.
 * Incluye pistas de subtítulos (VTT) en español e inglés para accesibilidad.
 */
export default function Demo() {
  const t = useTranslations("Demo");
  const locale = useLocale();
  const lang = locale === "en" ? "en" : "es";
  const captions = t.raw("captions") as string[];
  const videoRef = useRef<HTMLVideoElement>(null);

  return (
    <section id="demo" className="scroll-mt-24 border-y border-border bg-surfaceSoft">
      <div className="mx-auto max-w-shell px-6 py-24">
        <SectionHeader title={t("title")} lead={t("lead")} />

        <Reveal className="mt-12">
          <figure>
            {/* Vídeo mudo con los rótulos quemados: la alternativa accesible es la transcripción. */}
            <div className="rounded-panel border border-border bg-card p-2 shadow-card">
              {/* oxlint-disable-next-line jsx-a11y/media-has-caption -- sin audio y con rótulos en la imagen */}
              <video
                ref={videoRef}
                className="w-full rounded-[18px] bg-surfaceStrong"
                width={1440}
                height={810}
                controls
                playsInline
                preload="metadata"
                poster={`/demo/nexus-demo-${lang}-poster.webp`}
                aria-label={t("videoLabel")}
                onPlay={() => {
                  if (videoRef.current) videoRef.current.muted = false;
                }}
              >
                <source src={`/demo/nexus-promo-${lang}.mp4`} type="video/mp4" />
                <track
                  kind="subtitles"
                  src="/demo/nexus-demo-es.vtt"
                  srcLang="es"
                  label="Español"
                  default={lang === "es"}
                />
                <track
                  kind="subtitles"
                  src="/demo/nexus-demo-en.vtt"
                  srcLang="en"
                  label="English"
                  default={lang === "en"}
                />
                {t("note")}
              </video>
            </div>
            <figcaption className="mt-4 text-center text-label text-muted">{t("note")}</figcaption>
          </figure>
        </Reveal>

        <Reveal className="mx-auto mt-8 max-w-2xl">
          <details className="rounded-panel border border-border bg-card px-5 py-4">
            <summary className="cursor-pointer text-label font-semibold">{t("transcript")}</summary>
            <ol className="mt-4 space-y-2 text-body text-muted">
              {captions.map((caption, i) => (
                <li key={i}>{caption}</li>
              ))}
            </ol>
          </details>
        </Reveal>
      </div>
    </section>
  );
}
