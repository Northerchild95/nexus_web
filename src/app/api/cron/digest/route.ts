import { NextResponse } from "next/server";
import { sendDigests } from "@/bot/application/digest";
import { createDigestDeps } from "@/bot/infrastructure/composition";
import { createLogger } from "@/lib/logger";

export const runtime = "nodejs";

const log = createLogger("digest");

/** Cron de resúmenes: Vercel Cron envía Authorization: Bearer $CRON_SECRET. */
export async function GET(req: Request) {
  const secret = process.env.CRON_SECRET;
  if (!secret || req.headers.get("authorization") !== `Bearer ${secret}`) {
    return new NextResponse("Unauthorized", { status: 401 });
  }

  const deps = createDigestDeps();
  if (!deps) return NextResponse.json({ error: "not_configured" }, { status: 503 });

  try {
    const report = await sendDigests(deps);
    log.info("resúmenes enviados", report);
    return NextResponse.json(report);
  } catch (e) {
    log.error("fallo al enviar resúmenes", e);
    return NextResponse.json({ error: "failed" }, { status: 500 });
  }
}
