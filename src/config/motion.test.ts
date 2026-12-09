import assert from "node:assert/strict";
import test from "node:test";
import { MOTION } from "./motion";
import { FAQ_ANIMATION_MS, FAQ_EASING } from "./ui";

test("tokens de movimiento: orden, curva y stagger coherentes", () => {
  const { fast, normal, slow } = MOTION.duration;
  assert.ok(fast > 0 && fast < normal && normal < slow);
  assert.match(MOTION.ease, /^cubic-bezier\(/);
  assert.ok(MOTION.stagger > 0 && MOTION.stagger < slow);
  assert.ok(MOTION.offset > 0 && MOTION.offset <= 24);
});

test("la FAQ usa los tokens globales de movimiento", () => {
  assert.equal(FAQ_ANIMATION_MS, MOTION.duration.slow);
  assert.equal(FAQ_EASING, MOTION.ease);
});
