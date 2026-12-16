import { chatPlainText } from "./chatText";

export type ExportableMessage = { role: "user" | "bot"; text: string; at?: number; error?: boolean };
export type TranscriptFormat = "txt" | "md";

export type TranscriptCopy = { title: string; you: string; bot: string; generated: string; none: string };

const chatLocale = (locale: string) => (locale === "en" ? "en" : "es");

export function transcriptCopy(locale: string): TranscriptCopy {
  return chatLocale(locale) === "en"
    ? { title: "Conversation with Nexus Life", you: "You", bot: "Nexus", generated: "Generated on", none: "(no messages)" }
    : { title: "Conversación con Nexus Life", you: "Tú", bot: "Nexus", generated: "Generada el", none: "(sin mensajes)" };
}

/** Hora local corta (HH:MM) o cadena vacía si el mensaje no tiene hora válida. */
export function formatChatTime(at: number | undefined, locale: string): string {
  if (!at || !Number.isFinite(at)) return "";
  try {
    return new Intl.DateTimeFormat(chatLocale(locale) === "en" ? "en-US" : "es-CO", {
      hour: "2-digit",
      minute: "2-digit",
      hour12: false,
    }).format(new Date(at));
  } catch {
    return "";
  }
}

/** Fecha larga legible (día, mes y año) para la cabecera de la exportación. */
export function formatChatDate(date: Date, locale: string): string {
  try {
    return new Intl.DateTimeFormat(chatLocale(locale) === "en" ? "en-US" : "es-CO", {
      day: "numeric",
      month: "long",
      year: "numeric",
    }).format(date);
  } catch {
    return "";
  }
}

/** Nombre de archivo estable y sin acentos: nexus-life-conversacion-AAAA-MM-DD.txt */
export function transcriptFilename(locale: string, ext: TranscriptFormat, date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  const base = chatLocale(locale) === "en" ? "conversation" : "conversacion";
  return `nexus-life-${base}-${y}-${m}-${d}.${ext}`;
}

/**
 * Construye la conversación exportable (TXT o Markdown). No incluye errores ni el saludo inicial:
 * solo lo que escribió la persona y lo que respondió el asistente.
 */
export function buildTranscript(
  messages: readonly ExportableMessage[],
  opts: { locale: string; format: TranscriptFormat; date: Date },
): string {
  const copy = transcriptCopy(opts.locale);
  const date = formatChatDate(opts.date, opts.locale);
  const rows = messages.filter((m) => !m.error && m.text.trim());
  const header = opts.format === "md"
    ? [`# ${copy.title}`, "", `_${copy.generated} ${date}_`]
    : [copy.title, `${copy.generated} ${date}`];
  const blocks = rows.map((m) => {
    const who = m.role === "user" ? copy.you : copy.bot;
    const time = formatChatTime(m.at, opts.locale);
    const label = opts.format === "md" ? `**${who}**${time ? ` · ${time}` : ""}` : `${who}${time ? ` · ${time}` : ""}`;
    // En TXT las respuestas del bot van en texto limpio (sin marcas de negrita); en Markdown se conservan.
    const body = opts.format === "txt" && m.role === "bot" ? chatPlainText(m.text) : m.text.trim();
    return `${label}\n${body}`;
  });
  return `${[...header, "", ...(blocks.length ? blocks.flatMap((b) => [b, ""]) : [copy.none, ""])].join("\n").trimEnd()}\n`;
}
