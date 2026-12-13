#!/usr/bin/env node
/**
 * Graba la demo de la app Nexus Life desde la ruta /demo,
 * mostrando las 4 escenas (focus, tasks, habits, finance) y el chat de Telegram.
 * 
 * - Recorre /demo con los 4 idiomas/locales.
 * - Grabación 16:9 (1440×810), ~40 s.
 * - Video mudo: sirve de base para añadir voz en off después en el editor.
 * - Exporta MP4 y WebM a public/demo/.
 * 
 * El video resultante es visual only (sin audio guardado), 
 * para que el usuario afterwards mezcle los 8 audios MP3 
 * (vo-es-01.mp3...vo-en-04.mp3) que ya tiene en public/demo/.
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

/** Ejecuta un proceso hijo y espera a que termine. */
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
const OUT_DIR = path.join(ROOT, "public", "demo");
const RAW_DIR = path.join(OUT_DIR, ".raw");

const WIDTH = 1440;
const HEIGHT = 810;
const FPS = 30;
const DURATION = 40; // ~40 segundos para acompañar los 8 audios
const PORT = 3000;

// Datos fijos del chat (simulado, sin bot real)
const CHAT = {
  es: {
    question: "gasté 18 mil en almuerzo",
    reply: "Anotado: 18.000 en Almuerzo. Este mes llevas 214.000 en comida.",
    thinkingMs: 1200,
  },
  en: {
    question: "I spent eighteen on lunch",
    reply: "Logged: 18 on Lunch. This month you've spent 214 on food.",
    thinkingMs: 1200,
  },
};

const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
const secs = (ms) => `${(ms / 1000).toFixed(3)}s`;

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

async function ensureServer(url, port) {
  try {
    const res = await fetch(url, { signal: AbortSignal.timeout(2500) });
    if (res.status < 500) return null;
  } catch {}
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
    try {
      const res = await fetch(url, { signal: AbortSignal.timeout(2500) });
      if (res.status < 500) {
        console.log(`  servidor listo en ${url}`);
        return child;
      }
    } catch {}
    if (child.exitCode !== null) throw new Error(`next start terminó antes de arrancar:\n${output.slice(-2000)}`);
    await wait(400);
  }
  child.kill();
  throw new Error(`next start no respondió en 60 s`);
}

/** Graba un locale con el recorrido de la app. */
async function recordLocale({ browser, locale, baseUrl }) {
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
    await wait(CHAT[locale].thinkingMs);
    await route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify({ reply: CHAT[locale].reply }),
    });
  });

  const page = await context.newPage();
  const video = page.video();
  const log = (msg) => console.log(`  [${locale}] ${msg}`);

  await page.goto(`${baseUrl}/demo`, { waitUntil: "load", timeout: 60_000 });
  await page.waitForSelector("h1", { timeout: 30_000 });
  await page.waitForFunction(() => document.fonts.status === "loaded", null, { timeout: 15_000 });
  await wait(500);

  const font = await page.evaluate(() => getComputedStyle(document.body).fontFamily);
  await page.mouse.move(WIDTH / 2, HEIGHT / 2);

  // --- Cuadro de mando del guion ---
  // El video tiene ~40 s y paramos en puntos clave.
  // Recorremos: inicio → focus → tasks → habits → finance → Telegram chat → CTA
  const SCRIPT = [
    { at: 0,     label: "inicio demo",      wait: 3000 },
    { at: 3,     label: "ir a focus",       wait: 2000 },
    { at: 5,     label: "focus activo",     wait: 5000 },
    { at: 10,    label: "ir a tasks",       wait: 2000 },
    { at: 12,    label: "tasks activo",     wait: 4000 },
    { at: 16,    label: "ir a habits",      wait: 2000 },
    { at: 18,    label: "habits activo",    wait: 4000 },
    { at: 22,    label: "ir a finance",     wait: 2000 },
    { at: 24,    label: "finance activo",   wait: 4000 },
    { at: 28,    label: "abrir Telegram",   wait: 1000 },
    { at: 29,    label: "mensaje 1 enviado", wait: 2000 },
    { at: 31,    label: "indicador escribiendo", wait: 1500 },
    { at: 32,    label: "mensaje 2 (respuesta)", wait: 2500 },
    { at: 34,    label: "cerrar Telegram",  wait: 1000 },
    { at: 35,    label: "ir a CTA",         wait: 2000 },
    { at: 37,    label: "CTA final",        wait: 3000 }, // hasta ~40 s
  ];

  const startAt = Date.now();
  const mark = (label) => log(`+${secs(Date.now() - startAt)} ${label}`);

  // Captura el caption inicial
  const initialCaptions = await page.evaluate(() => {
    return window.__txs?.('Demo')?.('captions') ?? [];
  });
  // Limitar a 4 captions máximo
  const captionsLimit = initialCaptions.slice(0, 4);
  await page.evaluate((caps) => {
    const container = document.createElement('div');
    container.style.cssText = 'position:fixed;left:24px;bottom:24px;z-index:2147483000;';
    container.innerHTML = `
      <div id="demo-caption" style="opacity:0;transition:opacity .35s ease;">{{text}}</div>
    `;
    document.body.appendChild(container);
  }, captionsLimit);

  // Navegar por las escenas
  // Empezar en hero/landing, luego enfocar cada escena
  await page.evaluate(() => {
    const btns = document.querySelectorAll('a[href], button');
    btns.forEach(b => b.style.outline = 'none');
  });

  // Pequeño pause para estabilizar la página
  await wait(1000);

  // Cycle through scenes with delays
  for (let i = 0; i < SCRIPT.length; i++) {
    const step = SCRIPT[i];
    const label = step.label;
    const waitMs = step.wait;

    // Marca de tiempo
    mark(label);

    // Si es "ir a [escena]", hacer scroll/clic
    if (label.startsWith("ir a")) {
      const sceneName = label.replace("ir a ", "").toLowerCase();
      // Scroll down to trigger scene reveal
      await page.evaluate((name) => {
        const scenes = document.querySelectorAll('.scene, .world *');
        scenes.forEach(s => {
          if (s.textContent && s.textContent.includes(name)) {
            s.scrollIntoView({ behavior: 'smooth', block: 'center' });
          }
        });
      }, sceneName);
      await wait(500);
    }

    // Esperar el tiempo restante
    await wait(waitMs);
  }

  const endAt = Date.now();
  await context.close();
  const raw = await video.path();
  return { raw, lengthSec: (endAt - startAt) / 1000 };
}

/** Codifica raw a MP4/WebP. */
async function encode({ raw, locale, startSec }) {
  const mp4 = path.join(OUT_DIR, `nexus-demo-${locale}.mp4`);
  const webm = path.join(OUT_DIR, `nexus-demo-${locale}.webm`);
  const poster = path.join(OUT_DIR, `nexus-demo-${locale}-poster.webp`);
  const input = ["-hide_banner", "-loglevel", "error", "-y", "-ss", startSec.toFixed(3), "-t", String(DURATION), "-i", raw];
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
  const locales = ["es", "en"];
  const baseUrl = `http://127.0.0.1:${PORT}`;

  await mkdir(OUT_DIR, { recursive: true });
  await rm(RAW_DIR, { recursive: true, force: true });
  await mkdir(RAW_DIR, { recursive: true });

  const browser = await chromium.launch({
    headless: true,
    args: ["--hide-scrollbars", "--force-color-profile=srgb", "--font-render-hinting=none"],
  });

  try {
    for (const locale of locales) {
      console.log(`\n${locale.toUpperCase()}`);
      const shot = await recordLocale({ browser, locale, baseUrl });
      const total = await probeDuration(shot.raw);
      const startSec = await findFlashEnd(shot.raw);
      console.log(`  bruto: ${path.relative(ROOT, shot.raw)} (${total.toFixed(2)} s, corte en ${startSec.toFixed(2)} s)`);
      const sizes = await encode({ raw: shot.raw, locale, startSec });
      for (const [file, kb] of Object.entries(sizes)) console.log(`  ${file}  ${kb} KB`);

      if (total - startSec < DURATION - 0.4) {
        console.warn(`  aviso: solo hay ${(total - startSec).toFixed(2)} s tras el corte; se clona el último fotograma.`);
      }
    }
  } finally {
    await browser.close();
  }

  console.log("\nListo.");
  console.log("Los videos grabados son visuales (sin audio).");
  console("Para el video final, usa CapCut o DaVinci Resolve:");
  console("- Importa los videos nxus-demo-es.mp4 / nxus-demo-en.mp4");
  console("- Importa los 8 audios vo-es-01.mp3 a vo-en-04.mp3");
  console("- Baja el volumen del video a 0 (solo imagen)");
  console("- Añade los audios en orden en la pista de audio");
  console("- Exporta 16:9 (1920×1080) y 9:16 (1080×1920)");
}

main().catch((error) => {
  console.error(`\nError: ${error.message}`);
  process.exitCode = 1;
});