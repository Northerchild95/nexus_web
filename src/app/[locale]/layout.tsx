import { headers } from "next/headers";
import type { Metadata, Viewport } from "next";
import { Plus_Jakarta_Sans } from "next/font/google";
import { notFound } from "next/navigation";
import { hasLocale, NextIntlClientProvider } from "next-intl";
import { getTranslations, setRequestLocale } from "next-intl/server";
import ThemeProvider from "@/components/ui/ThemeProvider";
import SmoothScroll from "@/components/world/SmoothScroll";
import { siteUrl } from "@/config/site";
import { routing } from "@/i18n/routing";
import "../globals.css";

const jakarta = Plus_Jakarta_Sans({ subsets: ["latin"], variable: "--font-jakarta" });

// Next genera `locale` como string; lo validamos con hasLocale antes de usarlo.
export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#f3f6fb" },
    { media: "(prefers-color-scheme: dark)", color: "#0b1220" },
  ],
};

type Props = { children: React.ReactNode; params: Promise<{ locale: string }> };

export function generateStaticParams() {
  return routing.locales.map((locale) => ({ locale }));
}

export async function generateMetadata({ params }: Omit<Props, "children">): Promise<Metadata> {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) return {};

  const headersList = await headers();
  const host = headersList.get("host");
  const protocol = process.env.NODE_ENV === "development" ? "http" : "https";
  const baseUrl = host ? `${protocol}://${host}` : siteUrl;

  const t = await getTranslations({ locale, namespace: "Meta" });
  return {
    metadataBase: new URL(siteUrl),
    title: t("title"),
    description: t("description"),
    alternates: {
      canonical: `${baseUrl}/${locale}`,
      languages: { es: `${baseUrl}/es`, en: `${baseUrl}/en`, "x-default": `${baseUrl}/es` },
    },
    openGraph: {
      title: t("title"),
      description: t("description"),
      locale,
      type: "website",
      siteName: "Nexus Life"
    },
    twitter: {
      card: "summary_large_image",
      title: t("title"),
      description: t("description")
    },
  };
}

export default async function LocaleLayout({ children, params }: Props) {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) notFound();
  setRequestLocale(locale);
  const a11y = await getTranslations({ locale, namespace: "A11y" });
  const meta = await getTranslations({ locale, namespace: "Meta" });

  return (
    <html lang={locale} className={jakarta.variable} suppressHydrationWarning>
      <head>
        <meta name="description" content={meta("description")} />
      </head>
      <body className="font-sans">
        <noscript>
          {/* Sin JS las escenas caen a lista vertical: se fuerza su visibilidad por si una regla futura la ocultara. */}
          <style>{`.world-fallback{opacity:1!important;transform:none!important}`}</style>
        </noscript>
        <a href="#main" className="sr-only rounded-full bg-brand-600 px-4 py-2 font-semibold text-white focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[60]">
          {a11y("skip")}
        </a>
        <ThemeProvider>
          <NextIntlClientProvider>
            <SmoothScroll />
            {children}
          </NextIntlClientProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}
