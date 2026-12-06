export type Rgb = readonly [number, number, number];

/** Lee los tokens RGB de un bloque CSS (:root / .dark) sin DEPENDENCIAS. */
export function parseTokenBlocks(css: string): { light: Record<string, Rgb>; dark: Record<string, Rgb> } {
  const read = (selector: string): Record<string, Rgb> => {
    const escaped = selector.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    const block = css.match(new RegExp(`${escaped}\\s*\\{([^}]*)\\}`));
    const tokens: Record<string, Rgb> = {};
    if (!block) return tokens;
    for (const m of block[1].matchAll(/--([\w-]+)\s*:\s*(\d{1,3})\s+(\d{1,3})\s+(\d{1,3})\s*;/g)) {
      tokens[m[1]] = [Number(m[2]), Number(m[3]), Number(m[4])];
    }
    return tokens;
  };
  return { light: read(":root"), dark: read(".dark") };
}

const channel = (v: number): number => {
  const s = v / 255;
  return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
};

export const luminance = ([r, g, b]: Rgb): number =>
  0.2126 * channel(r) + 0.7152 * channel(g) + 0.0722 * channel(b);

/** Ratio WCAG entre dos colores (1:1 a 21:1). */
export function contrastRatio(a: Rgb, b: Rgb): number {
  const la = luminance(a);
  const lb = luminance(b);
  return (Math.max(la, lb) + 0.05) / (Math.min(la, lb) + 0.05);
}
