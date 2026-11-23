import assert from "node:assert/strict";
import test from "node:test";
import { BOT_HISTORY_LIMIT, BOT_HISTORY_TTL_SEC } from "../../config/bot";
import { createUpstashHistory } from "./upstashHistory";

const jsonRes = (result: unknown) => new Response(JSON.stringify({ result }), { status: 200 });

test("historial: GET/SET/EXPIRE/DEL por REST y datos corruptos → vacío", async () => {
  const calls: (string | number)[][] = [];
  let stored: string | null = null;
  const history = createUpstashHistory("https://u", "tok", (async (_u: unknown, init: RequestInit) => {
    const cmd = JSON.parse(init.body as string) as (string | number)[];
    calls.push(cmd);
    if (cmd[0] === "GET") return jsonRes(stored);
    if (cmd[0] === "SET") { stored = String(cmd[2]); return jsonRes("OK"); }
    return jsonRes(1);
  }) as typeof fetch);

  assert.deepEqual(await history.load(1), []);
  assert.deepEqual(calls[0], ["GET", "nexus:chat:1"]);
  const turns = [{ role: "user" as const, content: "hola" }, { role: "assistant" as const, content: "hi" }];
  await history.save(1, turns);
  assert.deepEqual(calls[1], ["SET", "nexus:chat:1", JSON.stringify(turns)]);
  assert.deepEqual(calls[2], ["EXPIRE", "nexus:chat:1", BOT_HISTORY_TTL_SEC]);
  assert.deepEqual(await history.load(1), turns);
  await history.clear(1);
  assert.deepEqual(calls[4], ["DEL", "nexus:chat:1"]);
  stored = "{corrupto";
  assert.deepEqual(await history.load(1), []);
});

test("historial: acota los mensajes y descarta entradas inválidas", async () => {
  let stored = "";
  const history = createUpstashHistory("https://u", "tok", (async (_u: unknown, init: RequestInit) => {
    const cmd = JSON.parse(init.body as string) as (string | number)[];
    if (cmd[0] === "SET") { stored = String(cmd[2]); return jsonRes("OK"); }
    return jsonRes(cmd[0] === "GET" ? stored : 1);
  }) as typeof fetch);

  const many = Array.from({ length: BOT_HISTORY_LIMIT + 4 }, (_, i) => ({
    role: (i % 2 ? "assistant" : "user") as "user" | "assistant",
    content: `m${i}`,
  }));
  await history.save(1, many);
  assert.equal(JSON.parse(stored).length, BOT_HISTORY_LIMIT);
  stored = JSON.stringify([{ role: "user", content: "ok" }, { role: "system", content: "mal" }, null]);
  assert.deepEqual(await history.load(1), [{ role: "user", content: "ok" }]);
});
