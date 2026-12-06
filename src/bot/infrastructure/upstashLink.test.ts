import assert from "node:assert/strict";
import test from "node:test";
import { createUpstashLink } from "./upstashLink";

const jsonRes = (result: unknown) => new Response(JSON.stringify({ result }), { status: 200 });

function fake() {
  const kv = new Map<string, string>();
  const sets = new Map<string, Set<string>>();
  const calls: (string | number)[][] = [];
  const store = createUpstashLink("https://u", "tok", (async (_u: unknown, init: RequestInit) => {
    const cmd = JSON.parse(init.body as string) as (string | number)[];
    calls.push(cmd);
    const op = String(cmd[0]);
    const key = String(cmd[1]);
    if (op === "SET") { kv.set(key, String(cmd[2])); return jsonRes("OK"); }
    if (op === "GET") return jsonRes(kv.get(key) ?? null);
    if (op === "DEL") { kv.delete(key); sets.delete(key); return jsonRes(1); }
    if (op === "SADD") {
      if (!sets.has(key)) sets.set(key, new Set());
      sets.get(key)!.add(String(cmd[2]));
      return jsonRes(1);
    }
    if (op === "SREM") { sets.get(key)?.delete(String(cmd[2])); return jsonRes(1); }
    if (op === "SMEMBERS") return jsonRes([...(sets.get(key) ?? [])]);
    return jsonRes(null);
  }) as typeof fetch);
  return { store, kv, sets, calls };
}

test("el código caduca y se puede canjear una sola vez", async () => {
  const f = fake();
  assert.equal(await f.store.issue(7, "123456"), true);
  assert.deepEqual(f.calls[0], ["SET", "nexus:link:123456", "7", "EX", 600, "NX"]);
  assert.equal(await f.store.claim("123456"), 7);
  assert.equal(await f.store.claim("123456"), null);
  assert.equal(f.kv.has("nexus:link:123456"), false);
});

test("vínculo por visitante y desvinculo desde la web", async () => {
  const f = fake();
  await f.store.bind("visitor-a", 7);
  assert.equal(await f.store.get("visitor-a"), 7);
  assert.deepEqual([...(f.sets.get("nexus:chatlinks:7") ?? [])], ["visitor-a"]);
  await f.store.unbind("visitor-a");
  assert.equal(await f.store.get("visitor-a"), null);
  assert.equal(f.sets.get("nexus:chatlinks:7")?.size, 0);
});

test("desvincular desde Telegram rompe todos los navegadores ligados", async () => {
  const f = fake();
  await f.store.bind("a", 7);
  await f.store.bind("b", 7);
  await f.store.unbindChat(7);
  assert.equal(await f.store.get("a"), null);
  assert.equal(await f.store.get("b"), null);
  assert.equal(f.sets.has("nexus:chatlinks:7"), false);
});
