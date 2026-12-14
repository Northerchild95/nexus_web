import { notFound } from "next/navigation";
import { hasLocale } from "next-intl";
import { setRequestLocale } from "next-intl/server";
import Chat from "@/components/chat/Chat";
import About from "@/components/sections/About";
import Contact from "@/components/sections/Contact";
import Demo from "@/components/sections/Demo";
import BotSection from "@/components/sections/BotSection";
import Faq from "@/components/sections/Faq";
import Features from "@/components/sections/Features";
import Footer from "@/components/sections/Footer";
import Header from "@/components/sections/Header";
import Hero from "@/components/sections/Hero";
import HowItWorks from "@/components/sections/HowItWorks";
import Milestones from "@/components/sections/Milestones";
import Opinions from "@/components/sections/Opinions";
import Pricing from "@/components/sections/Pricing";
import Privacy from "@/components/sections/Privacy";
import Subscribe from "@/components/sections/Subscribe";
import Tech from "@/components/sections/Tech";
import JsonLd from "@/components/ui/JsonLd";
import WorldSection from "@/components/world/WorldSection";
import { showContactSection } from "@/config/contact";
import { OPINIONS_ENABLED } from "@/config/opinions";
import { getTranslations } from "next-intl/server";
import { siteUrl } from "@/config/site";
import { subscribeEnabled } from "@/config/subscribe";
import { routing } from "@/i18n/routing";
import { buildWebSiteJsonLd } from "@/lib/seo/jsonld";

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) return {};
  const t = await getTranslations({ locale, namespace: "Meta" });
  return {
    title: t("title"),
    description: t("description"),
  };
}

export default async function HomePage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) notFound();
  setRequestLocale(locale);
  return (
    <main id="main">
      <JsonLd data={buildWebSiteJsonLd("Nexus Life", `${siteUrl}/${locale}`, locale)} />
      <Header subscribeEnabled={subscribeEnabled} />
      <Hero />
      <WorldSection />
      <Demo />
      <HowItWorks />
      <Features />
      <Pricing />
      <About />
      <Tech />
      <Milestones />
      {OPINIONS_ENABLED && <Opinions />}
      <Faq />
      <Privacy />
      <Subscribe />
      <BotSection />
      {showContactSection && <Contact />}
      <Footer />
      <Chat />
    </main>
  );
}
