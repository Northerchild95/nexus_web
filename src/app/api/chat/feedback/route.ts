import { NextRequest, NextResponse } from "next/server";
import { createFeedbackDeps } from "@/bot/infrastructure/composition";
import { clientIp, isSameOrigin } from "@/lib/http";
import { createLogger } from "@/lib/logger";

export const runtime = "nodejs";

const log = createLogger("chat-feedback");
const MAX_BODY = 256;

/**
 * Voto anónimo 👍/👎 sobre una respuesta del chat web.
 * No guarda el texto ni identifica al visitante: solo incrementa contadores agregados.
 * Siempre responde 200 si el voto es válido, aunque falle el registro.
 */
export async function POST(req: NextRequest) {
  if (!isSameOrigin(req.headers.get("origin"), req.headers.get("host"))) {
    return NextResponse.json({ error: "forbidden" }, { status: 403 });
  }
  const raw = await req.text();
  if (raw.length > MAX_BODY) return NextResponse.json({ error: "too_large" }, { status: 413 });

  let body: { vote?: unknown };
  try {
    body = JSON.parse(raw);
  } catch {
    return NextResponse.json({ error: "invalid" }, { status: 400 });
  }
  if (body?.vote !== "up" && body?.vote !== "down") {
    return NextResponse.json({ error: "invalid" }, { status: 400 });
  }

  try {
    const { limiter, record } = createFeedbackDeps();
    if (!(await limiter.allow(clientIp(req.headers)))) {
      return NextResponse.json({ error: "rate_limited" }, { status: 429 });
    }
    if (record) {
      try {
        await record(body.vote);
      } catch (e) {
        log.warn("fallo al registrar feedback", e);
      }
    } else {
      log.info("feedback anónimo", { vote: body.vote });
    }
  } catch (e) {
    log.warn("fallo al procesar feedback", e);
  }
  return NextResponse.json({ ok: true });
}
