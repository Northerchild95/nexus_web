import assert from "node:assert/strict";
import test from "node:test";
import { postFeedback } from "./chatClient";

test("postFeedback envía el voto y devuelve si fue aceptado", async () => {
  let seen: { url: unknown; body: unknown; method?: string } = { url: null, body: null };
  const ok = await postFeedback("up", (async (url: unknown, init: RequestInit) => {
    seen = { url, body: JSON.parse(init.body as string), method: init.method };
    return new Response(JSON.stringify({ ok: true }), { status: 200 });
  }) as typeof fetch);
  assert.equal(ok, true);
  assert.equal(seen.url, "/api/chat/feedback");
  assert.equal(seen.method, "POST");
  assert.deepEqual(seen.body, { vote: "up" });
});

test("postFeedback no lanza con error HTTP o de red", async () => {
  assert.equal(await postFeedback("down", (async () => new Response("{}", { status: 429 })) as typeof fetch), false);
  assert.equal(await postFeedback("down", (async () => { throw new Error("red"); }) as typeof fetch), false);
});
