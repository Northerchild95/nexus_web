import { useTranslations } from "next-intl";
import Logo from "@/components/ui/Logo";
import { contactChannels, showContactSection } from "@/config/contact";
import { OPINIONS_ENABLED } from "@/config/opinions";
import { visibleSections } from "@/config/sections";
import { subscribeEnabled } from "@/config/subscribe";
import { linkAttrs } from "@/lib/contact";

// El año se calcula una vez por proceso; dentro del render `new Date()` es una función impura.
const YEAR = new Date().getFullYear();

export default function Footer() {
  const t = useTranslations("Footer");
  const nav = useTranslations("Nav");
  const contact = useTranslations("Contact");
  const sections = visibleSections({ contact: showContactSection, subscribe: subscribeEnabled, opinions: OPINIONS_ENABLED });
  const columns = [
    { key: "product", links: sections.filter((s) => s.column === "product") },
    { key: "project", links: sections.filter((s) => s.column === "project") },
  ] as const;

  return (
    <footer className="border-t border-border py-16">
      <div className="mx-auto grid max-w-shell gap-12 px-6 md:grid-cols-4">
        <div>
          <Logo />
          <p className="mt-3 leading-7 text-muted">{t("title")}</p>
        </div>
        {columns.map((col) => (
          <nav key={col.key} aria-label={t(col.key)}>
            <h2 className="font-bold">{t(col.key)}</h2>
            <ul className="mt-4 space-y-2.5">
              {col.links.map((s) => (
                <li key={s.id}><a href={`#${s.id}`} className="text-muted hover:text-ink">{nav(s.id)}</a></li>
              ))}
            </ul>
          </nav>
        ))}
        {contactChannels.length > 0 && (
          <nav aria-label={t("contact")}>
            <h2 className="font-bold">{t("contact")}</h2>
            <ul className="mt-4 space-y-2.5">
              {contactChannels.map((c) => (
                <li key={c.id}>
                  <a href={c.href} {...linkAttrs(c)} className="text-muted hover:text-ink">
                    {contact(`${c.id}.label`)}
                  </a>
                </li>
              ))}
            </ul>
          </nav>
        )}
      </div>
      <div className="mx-auto mt-14 flex max-w-shell flex-wrap justify-between gap-2 border-t border-border px-6 pt-6 text-sm text-muted">
        <p>{t("copyright", { year: String(YEAR) })}</p>
        <p>{t("note")}</p>
      </div>
    </footer>
  );
}
