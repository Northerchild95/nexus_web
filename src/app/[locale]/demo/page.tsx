import { useLocale, useTranslations } from "next-intl";
import { SCENE_SIZE } from "@/config/scenes";
import { SCENES } from "@/config/scenes";
import WorldSection from "@/components/world/WorldSection";
import Reveal from "@/components/ui/Reveal";

export default function DemoPage() {
  const t = useTranslations("Demo");
  const locale = useLocale();
  const lang = locale === "en" ? "en" : "es";

  const captionsES = [
        "Nexus Life: tu día, en un solo sistema",
        "Foco, tareas, hábitos y gastos, conectados",
        "Todo a la vista, sin cambiar de aplicación",
        "Y si tienes una duda, pregúntale al asistente",
      ];
      const captionsEN = [
        "Nexus Life: your day, in one system",
        "Focus, tasks, habits and spending, connected",
        "Everything in sight, no app switching",
        "And if you have a question, ask the assistant",
      ];

  return (
    <section id="demo" className="scroll-mt-24 border-y border-border bg-surfaceSoft">
      <div className="mx-auto max-w-6xl px-6 py-24">
        <h1 className="text-2xl font-bold text-brand mb-6">{t("title")}</h1>
        <p className="text-body text-muted mb-8">{t("lead")}</p>

        <div className="relative h-[560] w-full rounded-panel border border-border bg-surfaceStrong shadow-card mb-8">
          <WorldSection />
        </div>

        <div className="space-y-6">
          {SCENES.map((scene) => {
            const titleKey = `${scene.id}.title`;
            const copyKey = `${scene.id}.copy`;
            return (
              <div
                key={scene.id}
                className="p-4 bg-card rounded-panel border border-border mb-4"
              >
                <h2 className="text-lg font-semibold text-brand">{t(titleKey)}</h2>
                <p className="text-body text-muted">{t(copyKey)}</p>
              </div>
            );
          })}
        </div>

        <Reveal className="mt-8">
          <figure>
            <video
              className="w-full rounded-panel border border-border bg-surfaceStrong shadow-card"
              width={1440}
              height={810}
              controls
              playsInline
              preload="none"
              poster={`/demo/nexus-demo-${lang}-poster.webp`}
              aria-label={t("videoLabel")}
            >
              <source src={`/demo/nexus-demo-${lang}.webm`} type="video/webm" />
              <source src={`/demo/nexus-demo-${lang}.mp4`} type="video/mp4" />
              {t("note")}
            </video>
            <figcaption className="mt-4 text-center text-label text-muted">{t("note")}</figcaption>
          </figure>
        </Reveal>

        const captionsES = [
        "Nexus Life: tu día, en un solo sistema",
        "Foco, tareas, hábitos y gastos, conectados",
        "Todo a la vista, sin cambiar de aplicación",
        "Y si tienes una duda, pregúntale al asistente",
      ];
      const captionsEN = [
        "Nexus Life: your day, in one system",
        "Focus, tasks, habits and spending, connected",
        "Everything in sight, no app switching",
        "And if you have a question, ask the assistant",
      ];

    const t = useTranslations("Demo");
    const locale = useLocale();
    const lang = locale === "en" ? "en" : "es";

    <Reveal className="mx-auto mt-8 max-w-2xl">
          <details className="rounded-panel border border-border bg-card px-5 py-4">
            <summary className="cursor-pointer text-label font-semibold">{t("transcript")}</summary>
            <ol className="mt-4 space-y-2 text-body text-muted">
              {locale === "es"
                ? captionsES.map((caption, i) => (
                    <li key={i}>{caption}</li>
                  ))
                : captionsEN.map((caption, i) => (
                    <li key={i}>{caption}</li>
                  ))}
            </ol>
          </details>
        </Reveal>
      </div>
    </section>
  );
}