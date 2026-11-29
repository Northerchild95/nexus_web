import assert from "node:assert/strict";
import test from "node:test";
import { PRICING } from "../config/pricing";
import { formatPrice, hasPrices, pricingSummary } from "./pricing";

test("sin precios publicados: texto pendiente en ambos idiomas", () => {
  assert.equal(hasPrices(), false);
  assert.match(pricingSummary("es"), /información de precios/);
  assert.match(pricingSummary("en"), /pricing information/);
});

test("con precios: muestra planes, moneda y características", () => {
  const plan = PRICING.plans[0];
  const original = { price: plan.price, features: plan.features };
  plan.price = 29000;
  plan.features = { es: ["Foco", "Tareas"], en: ["Focus", "Tasks"] };
  try {
    assert.equal(hasPrices(), true);
    assert.match(formatPrice(29000, "es"), /29\.000/);
    assert.match(pricingSummary("es"), /Planes disponibles/);
    assert.match(pricingSummary("es"), /Foco/);
    assert.match(pricingSummary("en"), /Available plans/);
    assert.match(pricingSummary("en"), /Focus/);
  } finally {
    plan.price = original.price;
    plan.features = original.features;
  }
});
