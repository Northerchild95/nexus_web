import assert from "node:assert/strict";
import test from "node:test";
import { PRICING } from "../config/pricing";
import { formatPrice, hasPrices, pricingOneLiner, pricingSummary } from "./pricing";

test("tres planes publicados en ambos idiomas", () => {
  assert.equal(hasPrices(), true);
  assert.equal(PRICING.plans.length, 3);
  assert.match(pricingSummary("es"), /Planes disponibles/);
  assert.match(pricingSummary("es"), /Gratis/);
  assert.match(pricingSummary("es"), /Pro/);
  assert.match(pricingSummary("es"), /Life/);
  assert.match(pricingSummary("en"), /Available plans/);
  assert.match(pricingSummary("en"), /Free/);
});

test("todos los planes tienen textos en ambos idiomas y solo uno destacado", () => {
  for (const p of PRICING.plans) {
    for (const loc of ["es", "en"] as const) {
      assert.ok(p.name[loc].trim(), p.id);
      assert.ok(p.features[loc].length > 0, `${p.id}/${loc} sin funciones`);
    }
  }
  assert.equal(PRICING.plans.filter((p) => p.highlight).length, 1);
});
test("formatea la moneda configurada", () => {
  assert.match(formatPrice(29000), /29\.000/);
  assert.match(formatPrice(59000), /59\.000/);
});

test("la versión de una línea cabe en la tarjeta decorativa", () => {
  const es = pricingOneLiner("es").replace(/\u00a0/g, " ");
  assert.match(es, /Gratis/);
  assert.match(es, /Pro/);
  assert.match(es, /Life/);
  assert.equal(es.split("\n").length, 1);
  assert.doesNotMatch(es, /\$\s*0/);
  assert.match(es, /Gratis · Pro \$ 29\.000\/mes · Life \$ 59\.000\/mes/);
  const en = pricingOneLiner("en").replace(/\u00a0/g, " ");
  assert.match(en, /Free/);
  assert.match(en, /^Free · Pro COP 29,000\/month · Life COP 59,000\/month$/);
});

test("si se vacían los precios, vuelve el texto pendiente", () => {
  const originals = PRICING.plans.map((p) => p.price);
  PRICING.plans.forEach((p) => { p.price = null; });
  try {
    assert.equal(hasPrices(), false);
    assert.match(pricingSummary("es"), /información de precios/);
    assert.match(pricingSummary("en"), /pricing information/);
  } finally {
    PRICING.plans.forEach((p, i) => { p.price = originals[i]; });
  }
});
