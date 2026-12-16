import { useTranslations } from "next-intl";
import Mascot from "@/components/ui/Mascot";
import Reveal from "@/components/ui/Reveal";

const PRINCIPLES = ["clarity", "calm", "consistency"] as const;

export default function About() {
  const t = useTranslations("About");
  return (
    <section id="about" className="mx-auto grid max-w-shell scroll-mt-24 gap-12 px-6 py-24 md:grid-cols-5">
      <Reveal className="md:col-span-2">
        <div className="flex h-full flex-col">
          <h2 className="text-heading font-bold">{t("title")}</h2>
          <div aria-hidden className="relative mt-8 flex min-h-[220px] flex-1 items-center justify-center md:mt-4 md:min-h-[260px]">
            <span className="absolute h-52 w-52 rounded-full bg-brand-50 sm:h-56 sm:w-56" />
            <span className="absolute h-64 w-64 rounded-full border border-brand-100 sm:h-72 sm:w-72" />
            <span className="absolute left-[calc(50%-104px)] top-7 h-2.5 w-2.5 rounded-full bg-brand-600 sm:left-[calc(50%-118px)]" />
            <span className="absolute left-[calc(50%+86px)] top-14 h-2 w-2 rounded-full bg-brand-400" />
            <span className="absolute bottom-9 left-[calc(50%-76px)] h-1.5 w-1.5 rounded-full bg-brand-300" />
            <span className="absolute bottom-16 left-[calc(50%+108px)] h-1.5 w-1.5 rounded-full bg-brand-600/60" />
            <Mascot pose="wave" className="relative h-36 w-auto sm:h-44" />
          </div>
        </div>
      </Reveal>
      <Reveal className="md:col-span-3" delay={60}>
        <p className="text-2xl font-semibold leading-9 tracking-tight">{t("lead")}</p>
        <p className="mt-5 text-lg leading-7 text-muted">{t("body")}</p>
        <dl className="mt-10 divide-y divide-border border-y border-border">
          {PRINCIPLES.map((p) => (
            <div key={p} className="grid gap-1 py-5 sm:grid-cols-3 sm:gap-6">
              <dt className="font-bold">{t(`${p}.title`)}</dt>
              <dd className="text-muted sm:col-span-2">{t(`${p}.text`)}</dd>
            </div>
          ))}
        </dl>
      </Reveal>
    </section>
  );
}
