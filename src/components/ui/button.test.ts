import assert from "node:assert/strict";
import test from "node:test";
import { buttonStyles } from "./button";

test("toda acción cumple el objetivo táctil y usa el radio de control", () => {
  for (const variant of ["primary", "secondary", "ghost"] as const) {
    for (const size of ["md", "lg"] as const) {
      const css = buttonStyles(variant, size);
      assert.match(css, /min-h-1[12]/);
      assert.match(css, /rounded-control/);
      assert.match(css, /text-label/);
    }
  }
});

test("el primario usa el acento y evita el hover que rompe en oscuro", () => {
  assert.match(buttonStyles("primary"), /bg-brand-600 text-white/);
  assert.match(buttonStyles("primary"), /hover:brightness-110/);
  assert.doesNotMatch(buttonStyles("primary"), /hover:bg-brand-700/);
});
