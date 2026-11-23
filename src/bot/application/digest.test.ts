import assert from "node:assert/strict";
import test from "node:test";
import { emptyUserData, type UserData } from "../domain/types";
import { sendDigests, type DigestDeps } from "./digest";

const monday = new Date("2026-11-23T13:30:00Z"); // 08:30 en Bogotá
const tuesday = new Date("2026-11-24T13:30:00Z");

function fake(opts: {
  data?: Record<number, UserData>;
  chats?: number[];
  claimed?: string[];
  failSend?: number[];
  failLoad?: number[];
} = {}) {
  const data = new Map<number, UserData>(Object.entries(opts.data ?? {}).map(([k, v]) => [Number(k), v]));
  const claimed = new Set(opts.claimed ?? []);
  const sent: number[] = [];
  const released: string[] = [];
  const deps: DigestDeps = {
    users: {
      load: async (id) => {
        if (opts.failLoad?.includes(id)) throw new Error("redis caído");
        return data.get(id) ?? emptyUserData();
      },
      save: async () => {},
    },
    subscribers: { list: async () => opts.chats ?? [...data.keys()] },
    claims: {
      claim: async (id, day) => {
        const k = `${id}:${day}`;
        if (claimed.has(k)) return false;
        claimed.add(k);
        return true;
      },
      release: async (id, day) => {
        released.push(`${id}:${day}`);
        claimed.delete(`${id}:${day}`);
      },
    },
    sender: async (id) => {
      if (opts.failSend?.includes(id)) throw new Error("telegram caído");
      sent.push(id);
    },
  };
  return { deps, sent, released, claimed };
}

const withDigest = (profile: UserData["profile"], extra: Partial<UserData> = {}): UserData => ({
  ...emptyUserData(),
  profile,
  ...extra,
});
const dueTask = (): Partial<UserData> => ({
  tasks: [{ id: "t", title: "pagar internet", due: "2026-11-23", priority: "high", done: false }],
});

test("diario: envía el resumen al chat suscrito", async () => {
  const f = fake({ data: { 7: withDigest({ name: "Camila", digest: "daily", locale: "es" }, dueTask()) } });
  const report = await sendDigests(f.deps, monday);
  assert.deepEqual(f.sent, [7]);
  assert.deepEqual(report, { candidates: 1, sent: 1, skipped: 0, failed: 0 });
});

test("semanal: solo se envía el lunes en la zona del usuario", async () => {
  const profile = { digest: "weekly" as const, timezone: "America/Bogota" };
  const onMonday = fake({ data: { 7: withDigest(profile, dueTask()) } });
  assert.equal((await sendDigests(onMonday.deps, monday)).sent, 1);
  const onTuesday = fake({ data: { 7: withDigest(profile, dueTask()) } });
  const report = await sendDigests(onTuesday.deps, tuesday);
  assert.deepEqual(onTuesday.sent, []);
  assert.equal(report.skipped, 1);
});

test("si ya está reclamado el día, no se duplica", async () => {
  const f = fake({
    data: { 7: withDigest({ digest: "daily" }, dueTask()) },
    claimed: ["7:2026-11-23"],
  });
  const report = await sendDigests(f.deps, monday);
  assert.deepEqual(f.sent, []);
  assert.equal(report.skipped, 1);
});

test("si falla Telegram, se libera la marca para reintentar", async () => {
  const f = fake({ data: { 7: withDigest({ digest: "daily" }, dueTask()) }, failSend: [7] });
  const report = await sendDigests(f.deps, monday);
  assert.equal(report.failed, 1);
  assert.deepEqual(f.released, ["7:2026-11-23"]);
  assert.equal(f.claimed.has("7:2026-11-23"), false);
});

test("sin datos, con resumen off y con fallo de carga: se omite sin romper el lote", async () => {
  const f = fake({
    chats: [1, 2, 3, 4],
    data: {
      1: emptyUserData(),
      2: withDigest({ digest: "off" }, dueTask()),
      3: withDigest({ digest: "daily" }, dueTask()),
      4: withDigest({ digest: "daily" }, dueTask()),
    },
    failLoad: [3],
  });
  const report = await sendDigests(f.deps, monday);
  assert.deepEqual(f.sent, [4]);
  assert.equal(report.failed, 1);
  assert.equal(report.skipped, 2);
});
