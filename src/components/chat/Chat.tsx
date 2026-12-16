import { useLocale, useTranslations } from "next-intl";
import { KNOWLEDGE, type BotLocale } from "@/bot/domain/knowledge";
import type { ChatTopic } from "@/lib/chatFollowUps";
import ChatWidget from "./ChatWidget";

// El menú del bot tiene 9 atajos (también se usa en Telegram). El widget abre con los cuatro
// más útiles y deja el resto a un clic para no convertir el estado vacío en un muro de botones.
const FEATURED = [0, 1, 6, 7]; // qué es, funciones, precio, lanzamiento

// Tras cada respuesta se proponen hasta tres preguntas relacionadas del mismo menú: son respuestas
// fijas de FAQ, así que orientan sin gastar IA y sin inventar funciones.
const TOPIC_INDEX: Record<ChatTopic, number> = {
  what: 0, features: 1, focus: 2, tasks: 3, habits: 4, finance: 5, price: 6, launch: 7, link: 8,
};
const TOPIC_NEXT: Record<ChatTopic, ChatTopic[]> = {
  what: ["features", "price", "launch"],
  features: ["price", "focus", "tasks"],
  focus: ["tasks", "habits", "features"],
  tasks: ["habits", "focus", "finance"],
  habits: ["tasks", "finance", "features"],
  finance: ["price", "features", "link"],
  price: ["features", "launch", "focus"],
  launch: ["price", "features", "link"],
  link: ["features", "price", "launch"],
};

/** Server Component: traduce las etiquetas y pasa solo datos simples al componente de cliente. */
export default function Chat() {
  const t = useTranslations("Chat");
  const locale = useLocale();
  const menu = KNOWLEDGE[(locale === "en" ? "en" : "es") as BotLocale].menu;
  const featured = FEATURED.map((index) => menu[index]).filter((s): s is string => typeof s === "string");
  const rest = menu.filter((_, index) => !FEATURED.includes(index));
  const followUps = Object.fromEntries(
    (Object.keys(TOPIC_NEXT) as ChatTopic[]).map((topic) => [
      topic,
      TOPIC_NEXT[topic].map((next) => menu[TOPIC_INDEX[next]]).filter((s): s is string => typeof s === "string"),
    ]),
  ) as Record<ChatTopic, string[]>;
  return (
    <ChatWidget
      locale={locale}
      suggestions={[...featured, ...rest]}
      featuredCount={featured.length}
      followUps={followUps}
      labels={{
        open: t("open"), close: t("close"), title: t("title"), greeting: t("greeting"), suggestions: t("suggestions"),
        placeholder: t("placeholder"), send: t("send"), reset: t("reset"), thinking: t("thinking"), error: t("error"), rateLimited: t("rateLimited"),
        linkTitle: t("linkTitle"), linkPlaceholder: t("linkPlaceholder"), linkButton: t("linkButton"), linkError: t("linkError"), linked: t("linked"), unlink: t("unlink"),
        more: t("more"), less: t("less"),
        subtitle: t("subtitle"), aiNote: t("aiNote"), privacy: t("privacy"), copy: t("copy"), copied: t("copied"), retry: t("retry"),
        followUps: t("followUps"), export: t("export"), exportHint: t("exportHint"), exportTxt: t("exportTxt"), exportMd: t("exportMd"),
        exportPdf: t("exportPdf"), exported: t("exported"),
        listen: t("listen"), stopSpeaking: t("stopSpeaking"), dictate: t("dictate"), stopDictation: t("stopDictation"),
        dictating: t("dictating"), voiceTitle: t("voiceTitle"), voiceNote: t("voiceNote"), voiceAllow: t("voiceAllow"),
        voiceCancel: t("voiceCancel"), micDeniedTitle: t("micDeniedTitle"), micDenied: t("micDenied"),
        micErrorTitle: t("micErrorTitle"), micError: t("micError"), micInsecureTitle: t("micInsecureTitle"),
        micInsecure: t("micInsecure"), micRetry: t("micRetry"), dismiss: t("dismiss"), helpful: t("helpful"),
        notHelpful: t("notHelpful"), feedbackThanks: t("feedbackThanks"),
      }}
    />
  );
}
