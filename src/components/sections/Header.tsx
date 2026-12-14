"use client";

import { useEffect, useRef, useState } from "react";
import { useTranslations } from "next-intl";
import LocaleSwitcher from "@/components/ui/LocaleSwitcher";
import ThemeSwitcher from "@/components/ui/ThemeSwitcher";
import Logo from "@/components/ui/Logo";
import { buttonStyles } from "@/components/ui/button";
import { showContactSection } from "@/config/contact";
import { OPINIONS_ENABLED } from "@/config/opinions";
import { visibleSections } from "@/config/sections";

export default function Header({ subscribeEnabled }: { subscribeEnabled: boolean }) {
  const links = visibleSections({
    contact: showContactSection,
    subscribe: subscribeEnabled,
    opinions: OPINIONS_ENABLED,
  }).filter((s) => s.nav);
  const t = useTranslations("Nav");
  const [open, setOpen] = useState(false);
  const menuButton = useRef<HTMLButtonElement>(null);

  // Escape cierra el menú y devuelve el foco al botón que lo abrió.
  useEffect(() => {
    if (!open) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return;
      setOpen(false);
      menuButton.current?.focus();
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [open]);

  const cta = subscribeEnabled
    ? { href: "#subscribe", label: t("subscribe") }
    : { href: "#demo", label: t("demo") };

  return (
    <header className="fixed inset-x-0 top-0 z-50 border-b border-border/75 bg-surface/85 backdrop-blur-xl">
      <div className="mx-auto flex h-16 max-w-shell items-center justify-between gap-4 px-4 sm:px-6">
        <a href="#top" aria-label="Nexus Life" className="inline-flex min-h-11 items-center rounded-control">
          <Logo />
        </a>

        <nav aria-label={t("label")} className="hidden items-center gap-0.5 lg:flex">
          {links.map(({ id }) => (
            <a
              key={id}
              href={`#${id}`}
              className="inline-flex min-h-10 items-center rounded-control px-3 text-label font-medium text-muted transition-colors hover:bg-surfaceStrong hover:text-ink"
            >
              {t(id)}
            </a>
          ))}
        </nav>

        <div className="hidden items-center gap-2 lg:flex">
          <LocaleSwitcher />
          <ThemeSwitcher />
          <a href={cta.href} className={buttonStyles("primary")}>
            {cta.label}
          </a>
        </div>

        <div className="flex items-center gap-2 lg:hidden">
          <a href={cta.href} className={buttonStyles("primary")}>
            {cta.label}
          </a>
          <button
            ref={menuButton}
            type="button"
            aria-expanded={open}
            aria-controls="mobile-menu"
            aria-label={open ? t("closeMenu") : t("openMenu")}
            onClick={() => setOpen((value) => !value)}
            className="grid h-11 w-11 place-items-center rounded-control border border-border bg-card text-ink transition-colors hover:bg-surfaceStrong"
          >
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden>
              {open ? <path d="M6 6l12 12M18 6L6 18" /> : <path d="M4 7h16M4 12h16M4 17h16" />}
            </svg>
          </button>
        </div>
      </div>

      {open && (
        <div id="mobile-menu" className="rise border-t border-border bg-surface lg:hidden">
          <nav aria-label={t("label")} className="mx-auto max-w-shell px-4 py-4 sm:px-6">
            <ul className="grid gap-1">
              {links.map(({ id }) => (
                <li key={id}>
                  <a
                    href={`#${id}`}
                    onClick={() => setOpen(false)}
                    className="flex min-h-12 items-center rounded-control px-3 text-body font-medium text-ink transition-colors hover:bg-surfaceStrong"
                  >
                    {t(id)}
                  </a>
                </li>
              ))}
            </ul>
            <div className="mt-4 flex items-center justify-between border-t border-border pt-4">
              <LocaleSwitcher />
              <ThemeSwitcher />
            </div>
          </nav>
        </div>
      )}
    </header>
  );
}
