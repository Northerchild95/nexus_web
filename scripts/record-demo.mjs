#!/usr/bin/env node
/**
 * Graba la demo de 20 s de Nexus Life desde la web real.
 *
 * - Recorre `/es` y `/en` con el mismo guion, así los dos vídeos son idénticos.
 * - Intercepta `/api/chat` para que la respuesta sea siempre la misma (sin Groq ni Upstash).
 * - Inyecta el cursor, los rótulos y la tarjeta final solo mientras graba: el markup real no cambia.
 * - Exporta MP4 (H.264), WebM (VP9) y póster WebP a `public/demo/`.
 *
 * Uso:
 *   npm run demo:record                 # los dos idiomas (requiere `npm run build`)
 *   npm run demo:record -- --locale es  # solo uno
 *   npm run demo:record -- --url http://localhost:3001   # usa un servidor ya levantado
 *   npm run demo:record -- --keep-raw   # conserva los .webm originales
 *
 * Requisitos: `npm run build` antes de grabar (el script levanta `next start` en el puerto 3311).
 */

import { spawn } from "node:child_process";
import { existsSync } from "node:fs";
import { mkdir, readFile, rm, stat } from "node:fs/promises";
import path from "node:path";
import process from "node:process";
import { fileURLToPath } from "node:url";
import ffmpeg from "ffmpeg-static";
import { chromium } from "playwright";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const OUT_DIR = path.join(ROOT, "public", "demo");
const RAW_DIR = path.join(OUT_DIR, ".raw");

const WIDTH = 1440;
const HEIGHT = 810;
const FPS = 30;
const DURATION = 60;
const PORT = 3311;

/** Datos fijos del chat: lo único inventado del vídeo, y es a propósito. */
const CHAT = {
  es: {
    question: "¿Cómo organizo mi día?",
    reply:
      "Empieza por lo importante: elige una tarea de prioridad alta, actívala en Foco y deja el resto para después. Yo te aviso cuando toque.",
    thinkingMs: 1200,
  },
  en: {
    question: "How do I plan my day?",
    reply:
      "Start with what matters: pick one high-priority task, run it in Focus, and leave the rest for later. I'll ping you when it's time.",
    thinkingMs: 1200,
  },
};

const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
const secs = (ms) => `${(ms / 1000).toFixed(3)}s`;

/** Espera hasta `offsetMs` desde el inicio del vídeo; si ya se pasó, no espera. */
async function holdUntil(startAt, offsetMs) {
  const remaining = startAt + offsetMs - Date.now();
  if (remaining > 0) await wait(remaining);
}

function parseArgs(argv) {
  const args = { locale: "both", url: null, keepRaw: false };
  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i];
    if (arg === "--locale") args.locale = argv[++i];
    else if (arg === "--url") args.url = argv[++i];
    else if (arg === "--keep-raw") args.keepRaw = true;
    else if (arg === "--help" || arg === "-h") args.help = true;
    else throw new Error(`argumento desconocido: ${arg}`);
  }
  if (!["es", "en", "both"].includes(args.locale)) throw new Error(`--locale inválido: ${args.locale}`);
  return args;
}

async function loadCopy(locale) {
  const file = path.join(ROOT, "src", "messages", `${locale}.json`);
  const data = JSON.parse(await readFile(file, "utf8"));
  const captions = data?.Demo?.captions;
  if (!Array.isArray(captions) || captions.length < 4 || captions.some((c) => typeof c !== "string")) {
    throw new Error(`${path.relative(ROOT, file)} necesita Demo.captions con al menos 4 textos`);
  }
  const thinking = data?.Chat?.thinking;
  if (typeof thinking !== "string") throw new Error(`${path.relative(ROOT, file)} necesita Chat.thinking`);
  return { captions, endTagline: data.Demo.endTagline ?? "", thinking };
}

function run(command, args, options = {}) {
  return new Promise((resolve, reject) => {
    const child = spawn(command, args, { ...options, stdio: ["ignore", "pipe", "pipe"] });
    let stderr = "";
    child.stdout?.on("data", () => {});
    child.stderr?.on("data", (chunk) => { stderr += chunk; });
    child.on("error", reject);
    child.on("close", (code) => {
      if (code === 0) resolve();
      else reject(new Error(`${path.basename(command)} falló (código ${code})\n${stderr.slice(-3000)}`));
    });
  });
}

async function reachable(url) {
  try {
    const res = await fetch(url, { signal: AbortSignal.timeout(2500) });
    return res.status < 500;
  } catch {
    return false;
  }
}

/** Momento, en segundos, en el que termina el fotograma azul de sincronización. */
function findFlashEnd(file) {
  return new Promise((resolve, reject) => {
    const child = spawn(
      ffmpeg,
      [
        "-hide_banner", "-loglevel", "error", "-i", file, "-t", "4",
        "-vf", "crop=2:2:719:404,fps=20,scale=1:1",
        "-f", "rawvideo", "-pix_fmt", "rgb24", "-",
      ],
      { stdio: ["ignore", "pipe", "pipe"] },
    );
    const chunks = [];
    let stderr = "";
    child.stdout.on("data", (chunk) => chunks.push(chunk));
    child.stderr.on("data", (chunk) => { stderr += chunk; });
    child.on("error", reject);
    child.on("close", (code) => {
      if (code !== 0) return reject(new Error(`no se pudo leer el marcador de sincronización:\n${stderr.slice(-800)}`));
      const buf = Buffer.concat(chunks);
      const frames = Math.floor(buf.length / 3);
      let end = -1;
      for (let i = 0; i < frames; i++) {
        const blue = buf[i * 3 + 2] > 140 && buf[i * 3] < 90 && buf[i * 3 + 1] < 120;
        if (blue) end = i;
        else if (end >= 0) break;
      }
      resolve(end < 0 ? 0 : (end + 1) / 20);
    });
  });
}
function probeDuration(file) {
  return new Promise((resolve, reject) => {
    const child = spawn(ffmpeg, ["-hide_banner", "-i", file], { stdio: ["ignore", "pipe", "pipe"] });
    let stderr = "";
    child.stderr.on("data", (chunk) => { stderr += chunk; });
    child.on("error", reject);
    child.on("close", () => {
      const match = stderr.match(/Duration:\s*(\d+):(\d+):(\d+(?:\.\d+)?)/);
      if (!match) return reject(new Error(`no se pudo leer la duración de ${path.basename(file)}`));
      resolve(Number(match[1]) * 3600 + Number(match[2]) * 60 + Number(match[3]));
    });
  });
}

/** Arranca `next start` si no hay un servidor al que apuntar. Devuelve el proceso o null. */
async function ensureServer(url, port) {
  if (await reachable(url)) return null;
  if (!existsSync(path.join(ROOT, ".next", "BUILD_ID"))) {
    throw new Error("No hay build de producción. Ejecuta `npm run build` antes de grabar.");
  }
  const bin = path.join(ROOT, "node_modules", "next", "dist", "bin", "next");
  const child = spawn(process.execPath, [bin, "start", "-p", String(port)], {
    cwd: ROOT,
    stdio: ["ignore", "pipe", "pipe"],
  });
  let output = "";
  child.stdout.on("data", (chunk) => { output += chunk; });
  child.stderr.on("data", (chunk) => { output += chunk; });

  const deadline = Date.now() + 60_000;
  while (Date.now() < deadline) {
    if (await reachable(url)) {
      console.log(`  servidor listo en ${url}`);
      return child;
    }
    if (child.exitCode !== null) throw new Error(`next start terminó antes de arrancar:\n${output.slice(-2000)}`);
    await wait(400);
  }
  child.kill();
  throw new Error(`next start no respondió en 60 s:\n${output.slice(-2000)}`);
}

/** Cursor, rótulos y tarjeta final: viven solo en la página grabada. */
async function installOverlay(page, { brand, tagline, fontFamily: font }) {
  await page.evaluate(
    ({ brand: brandText, tagline: taglineText, fontFamily }) => {
      if (document.getElementById("demo-overlay")) return;
      const css = `
        :root { --demo-ease: cubic-bezier(.22, 1, .36, 1); --demo-font: ${fontFamily}; }
        #demo-caption {
          position: fixed; left: 50%; bottom: 28px; z-index: 2147483000;
          max-width: min(780px, 74vw); display: flex; align-items: center;
          padding: 13px 24px; border-radius: 999px;
          background: rgb(var(--card) / .95); color: rgb(var(--ink));
          border: 1px solid rgb(var(--border) / .85);
          box-shadow: 0 18px 50px rgba(16, 32, 58, .18);
          font: 600 17px/1.35 var(--demo-font); letter-spacing: -.01em; text-align: center;
          backdrop-filter: blur(10px);
          opacity: 0; transform: translate(-50%, 16px); pointer-events: none;
          transition: opacity .35s var(--demo-ease), transform .45s var(--demo-ease);
        }
        #demo-caption.on { opacity: 1; transform: translate(-50%, 0); }
        #demo-cursor {
          position: fixed; left: 0; top: 0; width: 26px; height: 26px; margin: -13px 0 0 -13px;
          border-radius: 999px; z-index: 2147483001; pointer-events: none; opacity: 0;
          border: 2px solid rgb(var(--brand-600) / .85);
          background: rgb(255 255 255 / .55);
          box-shadow: 0 4px 16px rgba(16, 32, 58, .3), 0 0 0 4px rgb(var(--brand-500) / .12);
          transition: none;
        }
        #demo-cursor.ready { transition: transform .42s var(--demo-ease), opacity .25s linear; }
        #demo-cursor.visible { opacity: 1; }
        #demo-cursor::after {
          content: ""; position: absolute; inset: 9px; border-radius: 999px;
          background: rgb(var(--brand-600) / .9);
        }
        #demo-ripple {
          position: fixed; width: 16px; height: 16px; margin: -8px 0 0 -8px; border-radius: 999px;
          background: rgb(var(--brand-500) / .35); z-index: 2147482999; opacity: 0; pointer-events: none;
        }
        #demo-ripple.pop { animation: demo-pop .55s ease-out; }
        @keyframes demo-pop {
          from { opacity: .85; transform: scale(1); }
          to { opacity: 0; transform: scale(5.5); }
        }
        #demo-end {
          position: fixed; inset: 0; z-index: 2147482998; display: grid; place-items: center;
          opacity: 0; pointer-events: none; transition: opacity .6s var(--demo-ease);
          background:
            radial-gradient(120% 120% at 50% 10%, rgb(var(--card)) 0%, rgb(var(--surface)) 45%, rgb(var(--brand-100)) 100%);
        }
        #demo-end.on { opacity: 1; }
        #demo-end .demo-mark {
          width: 58px; height: 58px; border-radius: 18px; margin: 0 auto 22px;
          background: rgb(var(--brand-600)); box-shadow: 0 16px 40px rgb(var(--brand-600) / .35);
          display: grid; place-items: center; color: #fff; font: 700 26px/1 var(--demo-font);
        }
        #demo-end h2 {
          margin: 0; font: 700 56px/1.02 var(--demo-font); letter-spacing: -.04em; color: rgb(var(--ink));
        }
        #demo-end p {
          margin: 16px 0 0; font: 500 19px/1.5 var(--demo-font); color: rgb(var(--muted));
        }
      `;
      const style = document.createElement("style");
      style.id = "demo-overlay";
      style.textContent = css;
      document.head.append(style);

      const caption = document.createElement("div");
      caption.id = "demo-caption";

      const cursor = document.createElement("div");
      cursor.id = "demo-cursor";
      cursor.style.transform = "translate(720px, 405px)";

      const ripple = document.createElement("div");
      ripple.id = "demo-ripple";

      const end = document.createElement("div");
      end.id = "demo-end";
      end.innerHTML = `<div style="text-align:center">
        <div class="demo-mark">N</div>
        <h2></h2>
        <p></p>
      </div>`;
      end.querySelector("h2").textContent = brandText;
      end.querySelector("p").textContent = taglineText;

      // Fotograma de sincronización: se recorta al exportar y sirve para saber
      // dónde empieza de verdad la grabación.
      const flash = document.createElement("div");
      flash.id = "demo-flash";
      flash.style.cssText =
        "position:fixed;inset:0;z-index:2147483647;pointer-events:none;background:#1d4ed8;opacity:0";

      document.body.append(caption, end, ripple, cursor, flash);
      requestAnimationFrame(() => cursor.classList.add("ready"));

      window.__demo = {
        flash(on) {
          flash.style.opacity = on ? "1" : "0";
        },
        caption(text) {
          caption.textContent = text;
          caption.classList.add("on");
        },
        hideCaption() {
          caption.classList.remove("on");
        },
        cursor(x, y) {
          cursor.classList.add("visible");
          cursor.style.transform = `translate(${x}px, ${y}px)`;
        },
        click(x, y) {
          ripple.style.left = `${x}px`;
          ripple.style.top = `${y}px`;
          ripple.classList.remove("pop");
          void ripple.offsetWidth;
          ripple.classList.add("pop");
        },
        end() {
          caption.classList.remove("on");
          cursor.style.opacity = "0";
          end.classList.add("on");
        },
      };
    },
    { brand, tagline, fontFamily: font },
  );
}

/** Mueve el cursor real (para hovers) y el dibujado, y hace clic con su onda. */
async function clickOn(page, locator) {
  const box = await locator.boundingBox();
  if (!box) throw new Error("elemento sin caja: no está visible");
  const x = Math.round(box.x + box.width / 2);
  const y = Math.round(box.y + box.height / 2);
  await page.mouse.move(x, y);
  await page.evaluate(([px, py]) => window.__demo.cursor(px, py), [x, y]);
  await wait(460);
  await page.mouse.down();
  await wait(70);
  await page.mouse.up();
  await page.evaluate(([px, py]) => window.__demo.click(px, py), [x, y]);
  await wait(140);
}

/**
 * Vuela hasta una sección repartiendo la distancia exacta en eventos de rueda
 * durante `ms`. Lenis suma cada delta y se detiene en el objetivo. Después vuelve
 * a medir por si el layout (pin de ScrollTrigger) se movió a mitad de vuelo y
 * corrige el resto. `scrollTo` nativo no sirve porque Lenis lo sobrescribe.
 */
async function flyTo(page, selector, ms, align = 0.12) {
  const offset = () =>
    page.evaluate(
      ([selector, align]) => {
        const el = document.querySelector(selector);
        return el ? Math.round(el.getBoundingClientRect().top - window.innerHeight * align) : null;
      },
      [selector, align],
    );

  for (let pass = 0; pass < 3; pass++) {
    const off = await offset();
    if (off === null) throw new Error(`no existe ${selector}`);
    if (Math.abs(off) < 10) return;

    const duration = pass === 0 ? ms : 420;
    await page.evaluate(
      ({ delta, ms }) =>
        new Promise((resolve) => {
          const start = performance.now();
          let sent = 0;
          const step = (now) => {
            const progress = Math.min(1, (now - start) / ms);
            const d = Math.round(delta * progress - sent);
            if (d !== 0) {
              window.dispatchEvent(new WheelEvent("wheel", { deltaY: d, bubbles: true, cancelable: true }));
              sent += d;
            }
            if (progress < 1) requestAnimationFrame(step);
            else resolve(true);
          };
          requestAnimationFrame(step);
        }),
      { delta: off, ms: duration },
    );
    await settle(page, pass === 0 ? 1600 : 1400);

    if (pass > 0) console.log(`    ajuste ${selector}: ${off}px`);
  }
  throw new Error(`no se pudo encuadrar ${selector}`);
}

/** Espera a que Lenis termine de deslizar. */
async function settle(page, maxMs = 2600) {
  await page.evaluate(
    (maxMs) =>
      new Promise((resolve) => {
        const start = performance.now();
        let last = Math.round(window.scrollY);
        let stable = 0;
        const tick = () => {
          const y = Math.round(window.scrollY);
          if (y === last) stable++;
          else {
            stable = 0;
            last = y;
          }
          if (stable > 5 || performance.now() - start > maxMs) return resolve(true);
          requestAnimationFrame(tick);
        };
        requestAnimationFrame(tick);
      }),
    maxMs,
  );
}

async function recordLocale({ browser, locale, baseUrl, brand, tagline, copy }) {
  const chat = CHAT[locale];
  const context = await browser.newContext({
    viewport: { width: WIDTH, height: HEIGHT },
    deviceScaleFactor: 1,
    recordVideo: { dir: RAW_DIR, size: { width: WIDTH, height: HEIGHT } },
    colorScheme: "light",
    reducedMotion: "no-preference",
    locale: locale === "es" ? "es-ES" : "en-US",
    timezoneId: "Europe/Madrid",
  });

  // Respuesta fija: la demo no depende de Groq ni de Upstash.
  await context.route("**/api/chat", async (route) => {
    if (route.request().method() !== "POST") return route.continue();
    await wait(chat.thinkingMs);
    await route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify({ reply: chat.reply }),
    });
  });

  const page = await context.newPage();
  const video = page.video();
  const log = (msg) => console.log(`  [${locale}] ${msg}`);

  await page.goto(`${baseUrl}/${locale}`, { waitUntil: "load", timeout: 60_000 });
  await page.waitForSelector("h1", { timeout: 30_000 });
  await page.waitForFunction(() => document.fonts.status === "loaded", null, { timeout: 15_000 });
  await wait(500);

  const font = await page.evaluate(() => getComputedStyle(document.body).fontFamily);
  await installOverlay(page, { brand, tagline, fontFamily: font });
  await page.mouse.move(720, 405);

  // Marcador de sincronización (se recorta después) y arranque del guion.
  await page.evaluate(() => window.__demo.flash(true));
  await wait(280);
  await page.evaluate((text) => {
    window.__demo.flash(false);
    window.__demo.caption(text);
  }, copy.captions[0]);
  const startAt = Date.now();
  const mark = (label) => log(`+${secs(Date.now() - startAt)} ${label}`);

  mark("rótulo 1 (hero)");
  await wait(5000);

  await page.evaluate((text) => window.__demo.caption(text), copy.captions[1]);
  mark("rótulo 2 (vuelo)");
  await flyTo(page, "#features", 5000);
  mark("features");

  await page.evaluate((text) => window.__demo.caption(text), copy.captions[2]);
  await wait(14000);
  await flyTo(page, "#pricing", 4000);
  mark("pricing");
  await wait(7000);

  const launcher = page.locator("button[aria-expanded][aria-label]").first();
  await clickOn(page, launcher);
  await page.waitForSelector('[role="dialog"]', { timeout: 5000 });
  await wait(800);
  await page.evaluate((text) => window.__demo.caption(text), copy.captions[3]);
  mark("chat abierto");

  const dialog = page.locator('[role="dialog"]');
  await clickOn(page, dialog.locator("input").first());
  await dialog.locator("input").first().pressSequentially(chat.question, { delay: 60 });
  await wait(500);
  await clickOn(page, dialog.locator('button[type="submit"]').first());
  mark("pregunta enviada");
  await page.mouse.move(120, 430);
  await page.evaluate(() => window.__demo.cursor(120, 430));

  // El globo "pensando" también es un <p>: hay que esperar a que desaparezca.
  await page.waitForFunction(
    (thinking) => {
      const log = document.querySelector('[role="log"]');
      if (!log) return false;
      const bubbles = [...log.querySelectorAll("p")];
      return bubbles.length >= 3 && !bubbles.some((p) => p.textContent.trim() === thinking);
    },
    copy.thinking,
    { timeout: 15_000 },
  );
  mark("respuesta recibida");
  await wait(10000);

  await clickOn(page, launcher);
  await wait(800);

  await holdUntil(startAt, 54_000);
  await page.evaluate(() => window.__demo.end());
  mark("tarjeta final");
  await wait(5000);

  const endAt = Date.now();
  await context.close();
  const raw = await video.path();
  return { raw, lengthSec: (endAt - startAt) / 1000 };
}

async function encode({ raw, locale, startSec }) {
  const mp4 = path.join(OUT_DIR, `nexus-demo-${locale}.mp4`);
  const webm = path.join(OUT_DIR, `nexus-demo-${locale}.webm`);
  const poster = path.join(OUT_DIR, `nexus-demo-${locale}-poster.webp`);
  const input = ["-hide_banner", "-loglevel", "error", "-y", "-ss", startSec.toFixed(3), "-t", String(DURATION), "-i", raw];
  // El encoder de Playwright no escribe los tramos estáticos del final: se clona el último fotograma.
  const pad = "tpad=stop_mode=clone:stop_duration=3";

  await run(ffmpeg, [
    ...input,
    "-vf", `${pad},fps=${FPS},format=yuv420p`,
    "-t", String(DURATION),
    "-c:v", "libx264", "-preset", "slow", "-crf", "28", "-profile:v", "high",
    "-movflags", "+faststart", "-an", mp4,
  ]);
  await run(ffmpeg, [
    ...input,
    "-vf", `${pad},format=yuv420p`,
    "-t", String(DURATION),
    "-c:v", "libvpx-vp9", "-crf", "36", "-b:v", "0", "-row-mt", "1",
    "-deadline", "good", "-cpu-used", "2", "-an", webm,
  ]);
  await run(ffmpeg, [
    "-hide_banner", "-loglevel", "error", "-y",
    "-ss", (startSec + 1.4).toFixed(3), "-i", raw,
    "-frames:v", "1", "-c:v", "libwebp", "-quality", "82", poster,
  ]);

  const sizes = {};
  for (const file of [mp4, webm, poster]) {
    sizes[path.basename(file)] = Math.round((await stat(file)).size / 1024);
  }
  return sizes;
}

async function main() {
  const args = parseArgs(process.argv.slice(2));
  if (args.help) {
    console.log("Uso: node scripts/record-demo.mjs [--locale es|en|both] [--url http://host:puerto] [--keep-raw]");
    return;
  }

  const locales = args.locale === "both" ? ["es", "en"] : [args.locale];
  const baseUrl = (args.url ?? `http://127.0.0.1:${PORT}`).replace(/\/$/, "");

  await mkdir(OUT_DIR, { recursive: true });
  await rm(RAW_DIR, { recursive: true, force: true });
  await mkdir(RAW_DIR, { recursive: true });

  const copies = Object.fromEntries(await Promise.all(locales.map(async (l) => [l, await loadCopy(l)])));
  const brand = "Nexus Life";

  console.log(`Grabando ${locales.join(" + ")} (${WIDTH}×${HEIGHT}, ${FPS} fps objetivo)`);
  const server = args.url ? null : await ensureServer(baseUrl, PORT);
  const browser = await chromium.launch({
    headless: true,
    args: ["--hide-scrollbars", "--force-color-profile=srgb", "--font-render-hinting=none"],
  });

  const results = [];
  try {
    for (const locale of locales) {
      const copy = copies[locale];
      console.log(`\n${locale.toUpperCase()}`);
      const shot = await recordLocale({ browser, locale, baseUrl, brand, tagline: copy.endTagline, copy });
      const total = await probeDuration(shot.raw);
      const startSec = await findFlashEnd(shot.raw);
      console.log(`  bruto: ${path.relative(ROOT, shot.raw)} (${total.toFixed(2)} s, corte en ${startSec.toFixed(2)} s)`);
      const sizes = await encode({ raw: shot.raw, locale, startSec });
      results.push({ locale, ...shot, startSec, total, sizes });
      for (const [file, kb] of Object.entries(sizes)) console.log(`  ${file}  ${kb} KB`);

      if (total - startSec < DURATION - 0.4) {
        console.warn(`  aviso: solo hay ${(total - startSec).toFixed(2)} s tras el corte; se clona el último fotograma.`);
      }
    }
  } finally {
    await browser.close();
    server?.kill();
    if (!args.keepRaw) await rm(RAW_DIR, { recursive: true, force: true });
  }

  console.log("\nListo.");
  for (const r of results) {
    console.log(`  ${r.locale}: guion de ${r.lengthSec.toFixed(2)} s, bruto ${r.total.toFixed(2)} s, corte en ${r.startSec.toFixed(2)} s`);
  }
}

main().catch((error) => {
  console.error(`\nError: ${error.message}`);
  process.exitCode = 1;
});
