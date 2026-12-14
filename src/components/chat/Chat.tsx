import { useLocale, useTranslations } from "next-intl";
import { KNOWLEDGE, type BotLocale } from "@/bot/domain/knowledge";
import ChatWidget from "./ChatWidget";

// El menú del bot tiene 9 atajos (también se usa en Telegram). El widget abre con los cuatro
// más útiles y deja el resto a un clic para no convertir el estado vacío en un muro de botones.
const FEATURED = [0, 1, 6, 7]; // qué es, funciones, precio, lanzamiento

/** Server Component: traduce las etiquetas y pasa solo datos simples al componente de cliente. */
export default function Chat() {
  const t = useTranslations("Chat");
  const locale = useLocale();
  const menu = KNOWLEDGE[(locale === "en" ? "en" : "es") as BotLocale].menu;
  const featured = FEATURED.map((index) => menu[index]).filter((s): s is string => typeof s === "string");
  const rest = menu.filter((_, index) => !FEATURED.includes(index));
  return (
    <ChatWidget
      locale={locale}
      suggestions={[...featured, ...rest]}
      featuredCount={featured.length}
      labels={{
        open: t("open"), close: t("close"), title: t("title"), greeting: t("greeting"), suggestions: t("suggestions"),
        placeholder: t("placeholder"), send: t("send"), reset: t("reset"), thinking: t("thinking"), error: t("error"), rateLimited: t("rateLimited"),
        linkTitle: t("linkTitle"), linkPlaceholder: t("linkPlaceholder"), linkButton: t("linkButton"), linkError: t("linkError"), linked: t("linked"), unlink: t("unlink"),
        more: t("more"), less: t("less"),
      }}
    />
  );
}
