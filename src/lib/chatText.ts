export type InlinePart = { text: string; bold: boolean };
export type ChatLine = {
  kind: "text" | "bullet" | "ordered" | "blank";
  marker: string;
  parts: InlinePart[];
  /** Nivel de sangría (0–3) para listas anidadas como las del resumen de precios. */
  depth: number;
};

const ORDERED = /^\s*(\d{1,2})[.)]\s+(.*)$/;
const BULLET = /^\s*[-•*]\s+(.*)$/;

/** Solo negritas con `**…**`: nada de HTML ni enlaces, así el texto del modelo nunca se interpreta. */
export function splitBold(text: string): InlinePart[] {
  const parts: InlinePart[] = [];
  const re = /\*\*([^*]+)\*\*/g;
  let last = 0;
  let match: RegExpExecArray | null;
  while ((match = re.exec(text))) {
    if (match.index > last) parts.push({ text: text.slice(last, match.index), bold: false });
    parts.push({ text: match[1], bold: true });
    last = match.index + match[0].length;
  }
  if (last < text.length || !parts.length) parts.push({ text: text.slice(last), bold: false });
  return parts;
}

/**
 * Convierte las respuestas del bot en líneas simples: párrafos, listas numeradas («1. …»)
 * y viñetas («- …»). Las guías del bot ya usan ese formato; la IA a veces devuelve listas.
 */
export function parseChatText(raw: string): ChatLine[] {
  return raw
    .replace(/\r\n?/g, "\n")
    .trimEnd()
    .split("\n")
    .map<ChatLine>((line) => {
      if (!line.trim()) return { kind: "blank", marker: "", parts: [], depth: 0 };
      const spaces = (line.match(/^[ \t]*/)?.[0].replace(/\t/g, "  ").length ?? 0);
      const depth = Math.min(3, Math.floor(spaces / 2));
      const ordered = line.match(ORDERED);
      if (ordered) return { kind: "ordered", marker: `${ordered[1]}.`, parts: splitBold(ordered[2]), depth };
      const bullet = line.match(BULLET);
      if (bullet) return { kind: "bullet", marker: "•", parts: splitBold(bullet[1]), depth };
      return { kind: "text", marker: "", parts: splitBold(line), depth };
    });
}

/** Texto plano equivalente (sin marcas): útil para copiar o anunciar. */
export function chatPlainText(raw: string): string {
  return parseChatText(raw)
    .map((line) => (line.kind === "blank" ? "" : `${line.marker ? `${line.marker} ` : ""}${line.parts.map((p) => p.text).join("")}`))
    .join("\n");
}
