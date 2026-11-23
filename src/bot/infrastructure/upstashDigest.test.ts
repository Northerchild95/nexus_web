import assert from "node:assert/strict";
import test from "node:test";
import { emptyUserData } from "../domain/types";
import { createUpstashDigest, DIGEST_SET_KEY } from "./upstashDigest";
import { createUpstashStore } from "./upstashStore";

const jsonRes = (result: unknown) => new Response(JSON.stringify({ result }), { status: 200 });

test("directorio: SMEMBERS devuelve solo ids válidos", async () => {
  const calls: unknown[][] = [];
  const digest = createUpstashDigest("https://u", "tok", (async (_u: unknown, init: RequestInit) => {
    const cmd = JSON.parse(init.body as string);
    calls.push(cmd);
    return jsonRes(["7", "8", "abc", "0"]);
  }) as typeof fetch);
  assert.deepEqual(await digest.subscribers.list(), [7, 8]);
  assert.deepEqual(calls[0], ["SMEMBERS", DIGEST_SET_KEY]);
});

test("marcas: SET NX EX evita duplicados y DEL permite reintentar", async () => {
  const calls: unknown[][] = [];
  let exists = false;
  const digest = createUpstashDigest("https://u", "tok", (async (_u: unknown, init: RequestInit) => {
    const cmd = JSON.parse(init.body as string);
    calls.push(cmd);
    if (cmd[0] === "SET") {
      if (exists) return jsonRes(null);
      exists = true;
      return jsonRes("OK");
    }
    if (cmd[0] === "DEL") { exists = false; return jsonRes(1); }
    return jsonRes(null);
  }) as typeof fetch);
  assert.equal(await digest.claims.claim(7, "2026-11-23"), true);
  assert.deepEqual(calls[0], ["SET", "nexus:digest:7:2026-11-23", "1", "NX", "EX", 3600]);
  assert.equal(await digest.claims.claim(7, "2026-11-23"), false);
  await digest.claims.release(7, "2026-11-23");
  assert.deepEqual(calls[2], ["DEL", "nexus:digest:7:2026-11-23"]);
  assert.equal(await digest.claims.claim(7, "2026-11-23"), true);
});

test("el almacén mantiene el directorio al guardar", async () => {
  const calls: unknown[][] = [];
  const store = createUpstashStore("https://u", "tok", (async (_u: unknown, init: RequestInit) => {
    const cmd = JSON.parse(init.body as string);
    calls.push(cmd);
    return jsonRes(cmd[0] === "GET" ? null : "OK");
  }) as typeof fetch);
  const d = emptyUserData();
  d.profile = { digest: "daily" };
  await store.save(7, d);
  assert.deepEqual(calls[1], ["SADD", DIGEST_SET_KEY, "7"]);
  d.profile = { digest: "off" };
  await store.save(7, d);
  assert.deepEqual(calls[3], ["SREM", DIGEST_SET_KEY, "7"]);
});
