import { useTranslations } from "next-intl";
import LocaleSwitcher from "@/components/ui/LocaleSwitcher";
import ThemeSwitcher from "@/components/ui/ThemeSwitcher";
import { showContactSection } from "@/config/contact";
import { visibleSections } from "@/config/sections";
import { subscribeEnabled } from "@/config/subscribe";

const LINKS = visibleSections({ contact: showContactSection, subscribe: subscribeEnabled }).filter((s) => s.nav);

export default function Header() {
  const t = useTranslations("Nav");
  return (
    <header className="pointer-events-none fixed inset-x-0 top-0 z-50 flex items-center justify-between gap-3 px-4 py-4">
      <a href="#top" className="pointer-events-auto inline-flex min-h-11 items-center rounded-full bg-card px-4 text-label font-bold shadow-card">
        Nexus Life
      </a>
      <nav aria-label={t("label")} className="pointer-events-auto hidden rounded-full bg-card p-1 shadow-card md:flex">
        {LINKS.map(({ id: l }) => (
          <a key={l} href={`#${l}`} className="inline-flex min-h-11 items-center rounded-full px-4 text-label font-semibold text-muted hover:text-ink">
            {t(l)}
          </a>
        ))}
      </nav>
      <div className="pointer-events-auto flex items-center gap-2">
        {subscribeEnabled && (
          <a href="#subscribe" className="hidden min-h-11 items-center rounded-full bg-brand-600 px-4 text-label font-semibold text-white shadow-lift md:inline-flex">
            {t("subscribe")}
          </a>
        )}
        <ThemeSwitcher />
        <LocaleSwitcher />
      </div>
    </header>
  );
}
