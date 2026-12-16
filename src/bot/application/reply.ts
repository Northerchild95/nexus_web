import { randomInt } from "node:crypto";
import { BOT_HISTORY_LIMIT } from "../../config/bot";
import type { ChatTurn } from "../../config/chat";
import { createLogger } from "../../lib/logger";
import { execute, money } from "../domain/actions";
import { parseCommand } from "../domain/commands";
import { buildExpenseExport } from "../domain/exportExpenses";
import { faqScore, norm } from "../domain/faq";
import { KNOWLEDGE, type BotLocale } from "../domain/knowledge";
import { buildMenu } from "../domain/menu";
import { applyTone } from "../domain/tones";
import { isQuestion } from "../domain/detect";
import type { UserData } from "../domain/types";
import type { Deps, OutgoingDocument } from "./ports";
import { answerPublic } from "./publicReply";

const log = createLogger("bot");

export type Reply = { text: string; menu: string[]; documents?: OutgoingDocument[] };
export type ReplyInput = { text: string; chatId: number; updateId: number; locale: BotLocale; firstName?: string };

/**
 * Caso de uso: decide cómo responder a un mensaje.
 * Orden: /id, /start → botones del menú (FAQ) → [autorizado] comandos fijos → IA →
 * [público] FAQ → IA de preguntas → mensaje por defecto.
 * Devuelve null cuando el mensaje es un reintento ya procesado.
 */
export async function buildReply({ text, chatId, updateId, locale, firstName }: ReplyInput, deps: Deps): Promise<Reply | null> {
  const allowed = deps.isAllowed(chatId);
  const maybeStore = allowed ? deps.store : null;

  // Cargamos el perfil antes de elegir idioma y menú. Si Redis falla, seguimos en modo público.
  let data: UserData | null = null;
  if (maybeStore) {
    try {
      data = await maybeStore.load(chatId);
    } catch (e) {
      log.error("fallo al cargar datos personales", e);
    }
  }
  const store = data ? maybeStore : null;

  const profileLocale = data?.profile?.locale;
  const resolvedLocale: BotLocale = profileLocale === "es" || profileLocale === "en" ? profileLocale : locale;
  const k = KNOWLEDGE[resolvedLocale];
  const T = (es: string, en: string) => (resolvedLocale === "es" ? es : en);
  const today = deps.today();
  const menu = store && data ? buildMenu(k, data, today) : k.menu;
  const tone = data?.profile?.tone;

  // Memoria corta: solo chats autorizados, y se escribe aunque la acción no cambie los datos.
  let history: ChatTurn[] = [];
  if (store && deps.history) {
    try {
      history = await deps.history.load(chatId);
    } catch (e) {
      log.error("fallo al cargar memoria", e);
    }
  }

  // Nombre inicial desde Telegram; el usuario siempre puede cambiarlo con «llámame X».
  if (store && data && firstName && !data.profile?.name) {
    const name = firstName.replace(/\s+/g, " ").trim().slice(0, 40);
    if (name) data.profile = { ...data.profile, name };
  }

  if (store && data && updateId <= data.lastUpdate) return null; // reintento de Telegram: ya lo procesamos

  const finish = async (reply: Reply, rememberTurn = true, toneAware = true): Promise<Reply> => {
    const out: Reply = { ...reply, text: toneAware ? applyTone(reply.text, tone, resolvedLocale) : reply.text };
    if (store && data) {
      data.lastUpdate = updateId;
      try {
        await store.save(chatId, data);
      } catch (e) {
        log.error("fallo al guardar datos personales", e);
      }
      if (deps.history && rememberTurn) {
        const turns = [...history, { role: "user" as const, content: text }, { role: "assistant" as const, content: out.text }];
        try {
          await deps.history.save(chatId, turns.slice(-BOT_HISTORY_LIMIT));
        } catch (e) {
          log.error("fallo al guardar memoria", e);
        }
      }
    }
    return out;
  };

  if (/^\/id\b/i.test(text)) {
    return finish({
      menu,
      text: [
        `chat id: ${chatId}`,
        `autorizado (TELEGRAM_ALLOWED_CHAT_IDS): ${allowed ? "sí" : "no"}`,
        `Upstash configurado: ${deps.store ? "sí" : "no"}`,
        `Groq configurado: ${deps.agent ? "sí" : "no"}`,
        `nombre: ${data?.profile?.name ?? "—"}`,
        `idioma guardado: ${data?.profile?.locale ?? "—"}`,
        `tono: ${data?.profile?.tone ?? "—"}`,
      ].join("\n"),
    }, true, false);
  }

  if (/^\/(start|help)\b/i.test(text)) {
    const name = data?.profile?.name;
    const greeting = name ? `${T("¡Hola", "Hi")}, ${name}! ` : "";
    return finish({ text: greeting + (store ? k.welcomePersonal : k.welcome), menu });
  }

  if (/^\/(nuevo|new|reset|reiniciar)\b/i.test(text)) {
    if (deps.history) {
      try {
        await deps.history.clear(chatId);
      } catch (e) {
        log.error("fallo al borrar memoria", e);
      }
    }
    history = [];
    return finish({ text: T("Conversación reiniciada. ¿Qué hacemos?", "Conversation reset. What's next?"), menu }, false);
  }

  // Ni las etiquetas fijas ni las del menú con contador deben pasar por el agente.
  const menuLabels = [
    ...KNOWLEDGE.es.menu, ...KNOWLEDGE.en.menu,
    ...KNOWLEDGE.es.menuPersonal, ...KNOWLEDGE.en.menuPersonal,
    ...menu,
  ];
  const isMenuLabel = menuLabels.some((l) => norm(l) === norm(text));

  if (store && data && !isMenuLabel) {
    try {
      const action =
        parseCommand(text) ??
        // Pregunta libre con FAQ conocida (p. ej. «¿por qué es vincular con Telegram?»): respondemos por la
        // rama fija en vez de gastar una llamada al LLM. El agente sigue para el resto del texto.
        (faqScore(text, resolvedLocale) && isQuestion(text) ? { action: "faq" } : null) ??
        (deps.agent ? await deps.agent(text, resolvedLocale, today, history, tone) : null);
      // Un "unsupported" del LLM solo se ignora si la FAQ coincide con dos o más palabras clave.
      // Así «recuerdas … 24» se responde, pero «recuérdame pagar mañana» sigue siendo no soportado.
      if (action?.action === "link_start") {
        if (!deps.links) return finish({ text: k.unsupported, menu }, false);
        const code = String(randomInt(0, 1_000_000)).padStart(6, "0");
        const ok = await deps.links.issue(chatId, code);
        return finish({
          text: ok
            ? T(`Tu código es ${code}. Ábrelo en la web, abre el chat y pégalo en «Vincular». Caduca en 10 minutos.`, `Your code is ${code}. Open the web chat and paste it into "Link". It expires in 10 minutes.`)
            : T("No pude generar el código. Inténtalo de nuevo.", "Couldn't generate the code. Try again."),
          menu,
        }, false);
      }
      if (action?.action === "unlink_all") {
        await deps.links?.unbindChat(chatId);
        return finish({ text: T("Chat web desvinculado.", "Web chat unlinked."), menu }, false);
      }
      if (action?.action === "export_expenses") {
        const exp = buildExpenseExport(data, resolvedLocale, today, action.format);
        if (!exp.count) {
          return finish({
            text: T(
              "No hay gastos este mes para exportar. Registra uno con «gasto 18000 almuerzo».",
              "There are no expenses this month to export. Log one with \"spent 18000 on lunch\".",
            ),
            menu,
          }, false);
        }
        const formats = action.format === "csv"
          ? "CSV"
          : action.format === "pdf"
            ? "PDF"
            : T("CSV y PDF", "CSV and PDF");
        return finish({
          text: T(
            `Listo. Te envío los gastos de este mes: ${exp.count} ${exp.count === 1 ? "gasto" : "gastos"}, total ${money(exp.total, resolvedLocale)}. Formatos: ${formats}.`,
            `Done. Here are this month's expenses: ${exp.count} ${exp.count === 1 ? "expense" : "expenses"}, total ${money(exp.total, resolvedLocale)}. Formats: ${formats}.`,
          ),
          menu,
          documents: exp.documents,
        }, false);
      }
      if (action?.action === "unsupported") {
        const faq = faqScore(text, resolvedLocale);
        return finish({ text: faq && faq.score >= 2 ? faq.answer : k.unsupported, menu });
      }
      if (action && action.action !== "faq") {
        const actionLocale = action.action === "set_locale" ? action.locale : resolvedLocale;
        const { text: out } = execute(action, data, actionLocale, today);
        return finish({
          text: out,
          menu: action.action === "set_locale" ? buildMenu(KNOWLEDGE[action.locale], data, today) : menu,
        });
      }
    } catch (e) {
      log.error("fallo en datos personales", e); // degradamos al modo público en vez de romper
    }
  }

  const out = await answerPublic(text, resolvedLocale, deps.answerer, k.fallback, history, tone);
  return finish({ text: out, menu });
}
