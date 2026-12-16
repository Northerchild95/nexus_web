import assert from "node:assert/strict";
import test from "node:test";
import {
  VOICE_CONSENT_KEY,
  canSynthesize,
  getRecognitionCtor,
  grantVoiceConsent,
  hasVoiceConsent,
  isPermissionErrorName,
  joinDictation,
  pickVoice,
  readRecognition,
  recognitionErrorKind,
  revokeVoiceConsent,
  voiceLang,
  type RecognitionCtor,
  type RecognitionEvent,
} from "./chatVoice";

const memoryStorage = () => {
  const data = new Map<string, string>();
  return {
    data,
    getItem: (k: string) => data.get(k) ?? null,
    setItem: (k: string, v: string) => void data.set(k, v),
    removeItem: (k: string) => void data.delete(k),
  };
};
const brokenStorage = {
  getItem: () => { throw new Error("bloqueado"); },
  setItem: () => { throw new Error("bloqueado"); },
  removeItem: () => { throw new Error("bloqueado"); },
};

test("idioma de voz según el sitio", () => {
  assert.equal(voiceLang("es"), "es-CO");
  assert.equal(voiceLang("es-MX"), "es-CO");
  assert.equal(voiceLang("en"), "en-US");
  assert.equal(voiceLang("EN-gb"), "en-US");
});

test("consentimiento de voz en localStorage (y tolera almacenamiento bloqueado)", () => {
  const s = memoryStorage();
  assert.equal(hasVoiceConsent(s), false);
  grantVoiceConsent(s);
  assert.equal(s.data.get(VOICE_CONSENT_KEY), "1");
  assert.equal(hasVoiceConsent(s), true);
  revokeVoiceConsent(s);
  assert.equal(hasVoiceConsent(s), false);
  assert.equal(hasVoiceConsent(brokenStorage), false);
  grantVoiceConsent(brokenStorage); // no lanza
  revokeVoiceConsent(brokenStorage); // no lanza
});

test("detección de soporte: SpeechRecognition estándar, webkit o ninguno", () => {
  const std = function Fake() {} as unknown as RecognitionCtor;
  const webkit = function FakeWebkit() {} as unknown as RecognitionCtor;
  assert.equal(getRecognitionCtor({ SpeechRecognition: std }), std);
  assert.equal(getRecognitionCtor({ webkitSpeechRecognition: webkit }), webkit);
  assert.equal(getRecognitionCtor({ SpeechRecognition: std, webkitSpeechRecognition: webkit }), std);
  assert.equal(getRecognitionCtor({}), null);
  assert.equal(getRecognitionCtor(undefined), null);
  assert.equal(canSynthesize(undefined), false);
  assert.equal(canSynthesize({} as Partial<Window>), false);
  const synth = { speechSynthesis: {}, SpeechSynthesisUtterance: function () {} };
  assert.equal(canSynthesize(synth as unknown as Partial<Window>), true);
});

test("pickVoice prefiere coincidencia exacta, luego familia y por defecto/local", () => {
  const voices = [
    { lang: "en-US", default: false, localService: false, name: "en-remota" },
    { lang: "es-MX", default: false, localService: true, name: "es-mx" },
    { lang: "es-CO", default: false, localService: false, name: "es-co-remota" },
    { lang: "en_GB", default: true, localService: false, name: "en-gb" },
  ];
  assert.equal(pickVoice(voices, "es-CO")?.name, "es-co-remota");
  assert.equal(pickVoice(voices, "en-US")?.name, "en-remota"); // coincidencia exacta gana
  assert.equal(pickVoice(voices, "es-ES")?.name, "es-mx"); // familia es, local gana
  assert.equal(pickVoice([], "es-CO"), null);
  assert.equal(pickVoice([{ lang: "fr-FR", name: "fr" }], "es-CO"), null);
  const exact = [
    { lang: "es-CO", default: false, localService: false, name: "remota" },
    { lang: "es-CO", default: false, localService: true, name: "local" },
  ];
  assert.equal(pickVoice(exact, "es-CO")?.name, "local");
});

test("errores del micrófono: permiso denegado vs fallo genérico", () => {
  assert.equal(recognitionErrorKind("not-allowed"), "denied");
  assert.equal(recognitionErrorKind("service-not-allowed"), "denied");
  assert.equal(recognitionErrorKind("no-speech"), "error");
  assert.equal(recognitionErrorKind(undefined), "error");
  assert.equal(isPermissionErrorName("NotAllowedError"), true);
  assert.equal(isPermissionErrorName("SecurityError"), true);
  assert.equal(isPermissionErrorName("NotFoundError"), false);
  assert.equal(isPermissionErrorName(undefined), false);
});

test("joinDictation separa con un espacio, limpia espacios y respeta el máximo", () => {
  assert.equal(joinDictation("", "hola", 100), "hola");
  assert.equal(joinDictation("hola", "  mundo  ", 100), "hola mundo");
  assert.equal(joinDictation("hola ", "mundo", 100), "hola mundo");
  assert.equal(joinDictation("hola", "   ", 100), "hola");
  assert.equal(joinDictation("hola", "mundo", 7), "hola mu");
  assert.equal(joinDictation("hola", "mundo", 3), "hol");
});

test("readRecognition consolida finales y concatena el interino en curso", () => {
  const event = {
    resultIndex: 0,
    results: {
      length: 3,
      0: { isFinal: true, length: 1, 0: { transcript: " qué es " } },
      1: { isFinal: true, length: 1, 0: { transcript: "Nexus Life" } },
      2: { isFinal: false, length: 1, 0: { transcript: " y cómo" } },
    },
  } as RecognitionEvent;
  assert.deepEqual(readRecognition(event), { final: "qué es Nexus Life", interim: " y cómo" });
  const empty = { resultIndex: 0, results: { length: 1, 0: { isFinal: false, length: 1, 0: { transcript: "" } } } } as RecognitionEvent;
  assert.deepEqual(readRecognition(empty), { final: "", interim: "" });
});
