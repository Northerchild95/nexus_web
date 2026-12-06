import { randomUUID } from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { createChatDeps, createDeps } from "@/bot/infrastructure/composition";
import { clientIp, isSameOrigin } from "@/lib/http";
import { createLogger } from "@/lib/logger";

export const runtime = "nodejs";

const COOKIE = "nexus_vid";
const log = createLogger("chat-link");
const VALID_ID = /^[0-9a-f-]{36}$/;
const VALID_CODE = /^\d{6}$/;

const cookieOptions = {
  httpOnly: true,
  sameSite: "lax" as const,
  secure: process.env.NODE_ENV === "production",
  path: "/",
  maxAge: 60 * 60 * 24 * 30,
};

/** Canjea el código que dio el bot por un vínculo entre la cookie del navegador y el chat de Telegram. */
export async function POST(req: NextRequest) {
  if (!isSameOrigin(req.headers.get("origin"), req.headers.get("host"))) {
    return NextResponse.json({ error: "forbidden" }, { status: 403 });
  }
  const chatDeps = createChatDeps();
  const botDeps = createDeps();
  if (!chatDeps.links || !botDeps.store) return NextResponse.json({ error: "not_configured" }, { status: 503 });
  if (!(await chatDeps.limiter.allow(clientIp(req.headers)))) {
    return NextResponse.json({ error: "rate_limited" }, { status: 429 });
  }

  let body: { code?: unknown };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "invalid" }, { status: 400 });
  }
  const code = typeof body?.code === "string" ? body.code.trim() : "";
  if (!VALID_CODE.test(code)) return NextResponse.json({ error: "invalid" }, { status: 400 });

  try {
    const chatId = await chatDeps.links.claim(code);
    if (!chatId) return NextResponse.json({ error: "invalid" }, { status: 400 });

    const existing = req.cookies.get(COOKIE)?.value;
    const visitorId = existing && VALID_ID.test(existing) ? existing : randomUUID();
    await chatDeps.links.bind(visitorId, chatId);
    const data = await botDeps.store.load(chatId);

    const res = NextResponse.json({ ok: true, name: data.profile?.name ?? null });
    res.cookies.set(COOKIE, visitorId, cookieOptions);
    return res;
  } catch (e) {
    log.error("fallo al vincular", e);
    return NextResponse.json({ error: "server" }, { status: 500 });
  }
}

/** El visitante puede romper el vínculo cuando quiera. */
export async function DELETE(req: NextRequest) {
  if (!isSameOrigin(req.headers.get("origin"), req.headers.get("host"))) {
    return NextResponse.json({ error: "forbidden" }, { status: 403 });
  }
  const deps = createChatDeps();
  const visitorId = req.cookies.get(COOKIE)?.value;
  if (deps.links && visitorId && VALID_ID.test(visitorId)) await deps.links.unbind(visitorId);
  return NextResponse.json({ ok: true });
}
