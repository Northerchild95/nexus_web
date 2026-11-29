import assert from "node:assert/strict";
import test from "node:test";
import { PRICING } from "../config/pricing";
import { formatPrice, hasPrices, pricingSummary } from "./pricing";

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

test("formatea la moneda configurada", () => {
  assert.match(formatPrice(29000, "es"), /29\.000/);
  assert.match(formatPrice(59000, "en"), /59\.000/);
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
