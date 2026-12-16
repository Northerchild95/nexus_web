/** Utilidades puras para voz del chat web: consentimiento, idioma, voces y transcripción. Sin dependencias. */

export const VOICE_CONSENT_KEY = "nexus-chat-voice-consent";

export type VoiceStorage = Pick<Storage, "getItem" | "setItem" | "removeItem">;

/** Idioma que se pasa a SpeechRecognition y speechSynthesis según el idioma del sitio. */
export function voiceLang(locale: string): string {
  return locale.toLowerCase().startsWith("en") ? "en-US" : "es-CO";
}

/** El consentimiento se guarda en localStorage ("1") para no volver a pedirlo si el usuario aceptó. */
export function hasVoiceConsent(storage: VoiceStorage): boolean {
  try {
    return storage.getItem(VOICE_CONSENT_KEY) === "1";
  } catch {
    return false;
  }
}
export function grantVoiceConsent(storage: VoiceStorage): void {
  try {
    storage.setItem(VOICE_CONSENT_KEY, "1");
  } catch {
    // almacenamiento bloqueado: el consentimiento vale solo para esta sesión
  }
}
export function revokeVoiceConsent(storage: VoiceStorage): void {
  try {
    storage.removeItem(VOICE_CONSENT_KEY);
  } catch {
    // nada que borrar
  }
}

export type RecognitionAlternative = { transcript: string };
export type RecognitionResult = { isFinal: boolean; length: number; 0: RecognitionAlternative };
export type RecognitionResultList = { length: number; [index: number]: RecognitionResult };
export type RecognitionEvent = { resultIndex: number; results: RecognitionResultList };
export type RecognitionErrorEvent = { error?: string };

/** Interfaz mínima de SpeechRecognition (no está en lib.dom de TypeScript). */
export type RecognitionLike = {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  maxAlternatives: number;
  onstart: (() => void) | null;
  onresult: ((event: RecognitionEvent) => void) | null;
  onerror: ((event: RecognitionErrorEvent) => void) | null;
  onend: (() => void) | null;
  start(): void;
  stop(): void;
  abort(): void;
};
export type RecognitionCtor = new () => RecognitionLike;
export type SpeechWindow = Window & {
  SpeechRecognition?: RecognitionCtor;
  webkitSpeechRecognition?: RecognitionCtor;
};

export function getRecognitionCtor(win: Partial<SpeechWindow> | undefined): RecognitionCtor | null {
  if (!win) return null;
  return win.SpeechRecognition ?? win.webkitSpeechRecognition ?? null;
}

export function canSynthesize(win: Partial<Window> | undefined): boolean {
  if (!win || !("speechSynthesis" in win) || !win.speechSynthesis) return false;
  const w = win as unknown as { SpeechSynthesisUtterance?: unknown };
  return typeof w.SpeechSynthesisUtterance === "function";
}

/** Elige la voz más parecida al idioma: primero coincidencia exacta, luego misma familia (es/en). */
export function pickVoice<T extends { lang: string; default?: boolean; localService?: boolean }>(
  voices: readonly T[],
  lang: string,
): T | null {
  const target = lang.replace("_", "-").toLowerCase();
  const family = target.split("-")[0];
  const norm = (v: T) => v.lang.replace("_", "-").toLowerCase();
  const exact = voices.filter((v) => norm(v) === target);
  if (exact.length) return exact.find((v) => v.default) ?? exact.find((v) => v.localService) ?? exact[0];
  const sameFamily = voices.filter((v) => norm(v).split("-")[0] === family);
  if (sameFamily.length) return sameFamily.find((v) => v.default) ?? sameFamily.find((v) => v.localService) ?? sameFamily[0];
  return null;
}

export type MicErrorKind = "denied" | "error";

/** Los errores de permiso se explican distinto que un fallo genérico del micrófono. */
export function recognitionErrorKind(code: string | undefined): MicErrorKind {
  return code === "not-allowed" || code === "service-not-allowed" ? "denied" : "error";
}

/** Nombres de DOMException de getUserMedia/start() que equivalen a permiso denegado. */
export function isPermissionErrorName(name: string | undefined): boolean {
  return name === "NotAllowedError" || name === "SecurityError";
}

/** Añade texto al borrador con un solo espacio de separación y sin pasar del máximo. */
export function joinDictation(base: string, extra: string, max: number): string {
  const clean = extra.replace(/\s+/g, " ").trim();
  if (!clean) return base.slice(0, max);
  const sep = base && !/\s$/.test(base) ? " " : "";
  return `${base}${sep}${clean}`.slice(0, max);
}

/** Junta los resultados de una sesión completa: finales consolidados y el interino en curso. */
export function readRecognition(event: RecognitionEvent): { final: string; interim: string } {
  const finals: string[] = [];
  let interim = "";
  for (let i = 0; i < event.results.length; i++) {
    const result = event.results[i];
    if (!result) continue;
    const text = result[0]?.transcript ?? "";
    if (result.isFinal) finals.push(text.replace(/\s+/g, " ").trim());
    else interim += text;
  }
  return { final: finals.filter(Boolean).join(" "), interim };
}
