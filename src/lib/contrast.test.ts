import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { contrastRatio, parseTokenBlocks, type Rgb } from "./contrast";

const css = readFileSync(new URL("../app/globals.css", import.meta.url), "utf8");
const { light, dark } = parseTokenBlocks(css);
const WHITE: Rgb = [255, 255, 255];

const pairs = (t: Record<string, Rgb>) => [
  ["ink sobre surface", t.ink, t.surface, 4.5],
  ["ink sobre card", t.ink, t.card, 4.5],
  ["muted sobre surface", t.muted, t.surface, 4.5],
  ["muted sobre card", t.muted, t.card, 4.5],
  ["muted sobre surface-strong", t.muted, t["surface-strong"], 4.5],
  ["blanco sobre brand-600", WHITE, t["brand-600"], 4.5],
  ["brand-700 sobre card", t["brand-700"], t.card, 4.5],
] as const;

for (const [theme, tokens] of [["claro", light], ["oscuro", dark]] as const) {
  test(`contraste AA en tema ${theme}`, () => {
    for (const [label, fg, bg, min] of pairs(tokens)) {
      const ratio = contrastRatio(fg, bg);
      assert.ok(ratio >= min, `${label}: ${ratio.toFixed(2)}:1 < ${min}:1`);
    }
  });
}
