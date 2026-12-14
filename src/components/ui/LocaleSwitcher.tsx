"use client";
import { useLocale, useTranslations } from "next-intl";
import { usePathname, useRouter } from "@/i18n/navigation";
import { routing } from "@/i18n/routing";

export default function LocaleSwitcher() {
  const t = useTranslations("LocaleSwitcher");
  const locale = useLocale();
  const router = useRouter();
  const pathname = usePathname();

  return (
    <nav aria-label={t("label")} className="flex items-center rounded-control border border-border bg-card p-0.5">
      {routing.locales.map((l) => (
        <button
          key={l}
          type="button"
          lang={l}
          aria-current={l === locale ? "true" : undefined}
          onClick={() => router.replace(pathname, { locale: l })}
          className="inline-flex min-h-9 items-center rounded-[9px] px-2.5 text-label font-semibold text-muted transition-colors hover:text-ink aria-[current=true]:bg-brand-600 aria-[current=true]:text-white"
        >
          {t(l)}
        </button>
      ))}
    </nav>
  );
}
