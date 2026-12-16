"use client";
import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode, type SubmitEvent } from "react";
import { createPortal } from "react-dom";
import { useChat, type ChatMessage } from "@/hooks/useChat";
import { CHAT_MAX_LENGTH } from "@/config/chat";
import Mascot from "@/components/ui/Mascot";
import { buttonStyles } from "@/components/ui/button";
import { detectTopic, pickFollowUps, type ChatTopic } from "@/lib/chatFollowUps";
import {
  buildTranscript,
  formatChatDate,
  formatChatTime,
  transcriptCopy,
  transcriptFilename,
  type TranscriptFormat,
} from "@/lib/chatExport";
import { chatPlainText, parseChatText } from "@/lib/chatText";
import { postFeedback, type FeedbackVote } from "@/lib/chatClient";
import {
  canSynthesize,
  getRecognitionCtor,
  grantVoiceConsent,
  hasVoiceConsent,
  isPermissionErrorName,
  joinDictation,
  pickVoice,
  readRecognition,
  recognitionErrorKind,
  voiceLang,
  type RecognitionLike,
  type SpeechWindow,
} from "@/lib/chatVoice";
import { bubbleClass } from "./bubble";

export type ChatLabels = {
  open: string; close: string; title: string; greeting: string; suggestions: string;
  placeholder: string; send: string; reset: string; thinking: string; error: string; rateLimited: string;
  linkTitle: string; linkPlaceholder: string; linkButton: string; linkError: string; linked: string; unlink: string;
  more: string; less: string;
  subtitle: string; aiNote: string; privacy: string; copy: string; copied: string; retry: string;
  followUps: string; export: string; exportHint: string; exportTxt: string; exportMd: string; exportPdf: string; exported: string;
  listen: string; stopSpeaking: string; dictate: string; stopDictation: string; dictating: string;
  voiceTitle: string; voiceNote: string; voiceAllow: string; voiceCancel: string;
  micDeniedTitle: string; micDenied: string; micErrorTitle: string; micError: string;
  micInsecureTitle: string; micInsecure: string; micRetry: string; dismiss: string;
  helpful: string; notHelpful: string; feedbackThanks: string;
};

function LinkIcon({ className = "" }: { className?: string }) {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"
      strokeLinecap="round" strokeLinejoin="round" aria-hidden className={className}>
      <path d="M10 13a5 5 0 0 0 7.5.5l2-2a5 5 0 0 0-7-7l-1.1 1.1" />
      <path d="M14 11a5 5 0 0 0-7.5-.5l-2 2a5 5 0 0 0 7 7l1.1-1.1" />
    </svg>
  );
}

function ResetIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"
      strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <path d="M3 12a9 9 0 1 0 2.6-6.3L3 8" />
      <path d="M3 3v5h5" />
    </svg>
  );
}

function CloseIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"
      strokeLinecap="round" aria-hidden>
      <path d="M6 6l12 12M18 6L6 18" />
    </svg>
  );
}

function SendIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"
      strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <path d="M12 19V5M6 11l6-6 6 6" />
    </svg>
  );
}

function DownloadIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"
      strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <path d="M12 4v11m0 0-4-4m4 4 4-4M5 20h14" />
    </svg>
  );
}

function CopyIcon() {
  return (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"
      strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <rect x="9" y="9" width="11" height="11" rx="2" />
      <path d="M5 15H4a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1h10a1 1 0 0 1 1 1v1" />
    </svg>
  );
}

function CheckIcon() {
  return (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4"
      strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <path d="M4.5 12.5 9.5 17.5 19.5 6.5" />
    </svg>
  );
}

function RetryIcon() {
  return (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"
      strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <path d="M3 12a9 9 0 1 0 2.6-6.3L3 8" />
      <path d="M3 3v5h5" />
    </svg>
  );
}

function SpeakerIcon() {
  return (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"
      strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <path d="M4 9.5h3.5L12 5.5v13l-4.5-4H4z" />
      <path d="M15.5 9a4 4 0 0 1 0 6M18 6.5a7.5 7.5 0 0 1 0 11" />
    </svg>
  );
}

function StopIcon() {
  return (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor" aria-hidden>
      <rect x="6" y="6" width="12" height="12" rx="2" />
    </svg>
  );
}

function ThumbUpIcon() {
  return (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"
      strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <path d="M7 10v10H4V10h3z" />
      <path d="M7 10l3.2-6.2A1.4 1.4 0 0 1 12.3 5l-.8 4h4.4a2 2 0 0 1 2 2.4l-1 5.2a2 2 0 0 1-2 1.6H7" />
    </svg>
  );
}

function ThumbDownIcon() {
  return (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"
      strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <path d="M17 14V4h3v10h-3z" />
      <path d="M17 14l-3.2 6.2a1.4 1.4 0 0 1-2.1-1.2l.8-4H8.1a2 2 0 0 1-2-2.4l1-5.2a2 2 0 0 1 2-1.6H17" />
    </svg>
  );
}

function MicIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"
      strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <rect x="9" y="3" width="6" height="11" rx="3" />
      <path d="M5 11a7 7 0 0 0 14 0M12 18v3M9 21h6" />
    </svg>
  );
}

function AlertIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"
      strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <path d="M12 3.5 2.8 19.5h18.4L12 3.5z" />
      <path d="M12 9.5v4.5M12 17h.01" />
    </svg>
  );
}

type VoiceAlertKind = "denied" | "error" | "insecure";

/** Estado del permiso de micrófono; null si el navegador no permite consultarlo. */
async function queryMicPermission(): Promise<PermissionState | null> {
  try {
    if (!navigator.permissions?.query) return null;
    const status = await navigator.permissions.query({ name: "microphone" } as unknown as PermissionDescriptor);
    return status.state;
  } catch {
    return null;
  }
}

/** Pide el micrófono para que el navegador muestre su diálogo nativo de permiso. */
async function requestMicAccess(): Promise<"granted" | "denied" | "error" | "unsupported"> {
  const media = navigator.mediaDevices;
  if (!media?.getUserMedia) return "unsupported";
  try {
    const stream = await media.getUserMedia({ audio: true });
    stream.getTracks().forEach((track) => track.stop());
    return "granted";
  } catch (err) {
    return isPermissionErrorName((err as { name?: string } | null)?.name) ? "denied" : "error";
  }
}

/** Copia al portapapeles con un plan B para navegadores o contextos sin Clipboard API. */
async function copyText(text: string): Promise<boolean> {
  try {
    if (navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {
    // sigue con el método clásico
  }
  try {
    const area = document.createElement("textarea");
    area.value = text;
    area.setAttribute("readonly", "");
    area.style.position = "fixed";
    area.style.opacity = "0";
    document.body.appendChild(area);
    area.select();
    const ok = document.execCommand("copy");
    area.remove();
    return ok;
  } catch {
    return false;
  }
}

/** Descarga un archivo de texto generado en el navegador, sin pasar por el servidor. */
function downloadFile(name: string, content: string, mime: string): void {
  const url = URL.createObjectURL(new Blob([content], { type: mime }));
  const link = document.createElement("a");
  link.href = url;
  link.download = name;
  link.rel = "noopener";
  document.body.appendChild(link);
  link.click();
  link.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

/**
 * Respuestas del bot dentro de la misma burbuja `<p>`: párrafos, listas y negritas simples.
 * Las líneas son `<span>` de bloque para no anidar párrafos dentro de `<p>` (HTML válido).
 */
function RichBotText({ text }: { text: string }) {
  const lines = useMemo(() => parseChatText(text), [text]);
  return (
    <>
      {lines.map((line, i) => {
        if (line.kind === "blank") return <span key={i} aria-hidden="true" className="block h-2" />;
        // Sangría francesa: el marcador queda a la izquierda y las líneas partidas se alinean con el texto.
        const base = line.kind === "ordered" ? 20 : line.kind === "bullet" ? 16 : 0;
        const style = base ? { paddingLeft: base + line.depth * 12, textIndent: -base } : undefined;
        return (
          <span key={i} className="block" style={style}>
            {line.marker && <span className="font-semibold">{line.marker} </span>}
            {line.parts.map((part, j) =>
              part.bold ? <strong key={j} className="font-semibold">{part.text}</strong> : <span key={j}>{part.text}</span>,
            )}
          </span>
        );
      })}
    </>
  );
}

function MetaAction({ label, icon, onClick, pressed }: {
  label: string; icon: ReactNode; onClick: () => void; pressed?: boolean;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={label}
      title={label}
      aria-pressed={pressed}
      className={`inline-flex h-7 items-center gap-1 rounded-full px-2 text-xs font-medium transition-colors ${
        pressed ? "bg-brand-50 text-brand-700" : "text-muted hover:bg-surfaceStrong hover:text-ink"
      }`}
    >
      {icon}
      {label}
    </button>
  );
}

function VoteAction({ label, pressed, onClick, children }: {
  label: string; pressed: boolean; onClick: () => void; children: ReactNode;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={label}
      title={label}
      aria-pressed={pressed}
      className={`grid h-7 w-7 place-items-center rounded-full transition-colors ${
        pressed ? "bg-brand-50 text-brand-700" : "text-muted hover:bg-surfaceStrong hover:text-ink"
      }`}
    >
      {children}
    </button>
  );
}

function IconButton({
  label, onClick, expanded, controls, children, className = "",
}: {
  label: string;
  onClick: () => void;
  expanded?: boolean;
  controls?: string;
  children: ReactNode;
  className?: string;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={label}
      aria-expanded={expanded}
      aria-controls={controls}
      title={label}
      className={`grid h-9 w-9 shrink-0 place-items-center rounded-full text-muted transition-colors hover:bg-surfaceStrong hover:text-ink ${className}`}
    >
      {children}
    </button>
  );
}

export default function ChatWidget({ locale, labels, suggestions, followUps, featuredCount = 4 }: {
  locale: string;
  labels: ChatLabels;
  suggestions: string[];
  /** Seguimientos sugeridos por tema (etiquetas del menú del bot, ya traducidas). */
  followUps: Record<ChatTopic, string[]>;
  /** Atajos visibles al abrir; el resto se despliega con “Ver todas las opciones”. */
  featuredCount?: number;
}) {
  const [open, setOpen] = useState(false);
  const [waving, setWaving] = useState(false);
  const [draft, setDraft] = useState("");
  const [code, setCode] = useState("");
  const [linkError, setLinkError] = useState(false);
  const [showLink, setShowLink] = useState(false);
  const [showExport, setShowExport] = useState(false);
  const [showAll, setShowAll] = useState(false);
  const [copiedId, setCopiedId] = useState<number | null>(null);
  const [status, setStatus] = useState("");
  const [printing, setPrinting] = useState(false);
  const [printDate, setPrintDate] = useState<Date | null>(null);
  // Voz: soporte detectado tras montar (el SSR no pinta botones que dependan del navegador).
  const [canDictate, setCanDictate] = useState(false);
  const [canSpeak, setCanSpeak] = useState(false);
  const [consent, setConsent] = useState(false);
  const [showConsent, setShowConsent] = useState(false);
  const [dictating, setDictating] = useState(false);
  const [voiceAlert, setVoiceAlert] = useState<VoiceAlertKind | null>(null);
  const [speakingId, setSpeakingId] = useState<number | null>(null);
  // Votos 👍/👎 por id de mensaje; el clic en el mismo voto no reenvía.
  const [votes, setVotes] = useState<Record<number, FeedbackVote>>({});
  const { messages, pending, send, retry, reset, linkedName, link, unlink } = useChat(locale, {
    error: labels.error, rateLimited: labels.rateLimited, linked: labels.linked,
  });
  const input = useRef<HTMLInputElement>(null);
  const list = useRef<HTMLDivElement>(null);
  const dialog = useRef<HTMLDivElement>(null);
  const launcher = useRef<HTMLButtonElement>(null);
  const codeInput = useRef<HTMLInputElement>(null);
  const copyTimer = useRef<number | null>(null);
  const statusTimer = useRef<number | null>(null);
  const draftRef = useRef("");
  const recognition = useRef<RecognitionLike | null>(null);
  const recognitionToken = useRef(0);
  const speechToken = useRef(0);
  const printCopy = useMemo(() => transcriptCopy(locale), [locale]);

  const announce = (text: string) => {
    setStatus(text);
    if (statusTimer.current) window.clearTimeout(statusTimer.current);
    statusTimer.current = window.setTimeout(() => setStatus(""), 2600);
  };

  useEffect(() => {
    if (open) {
      input.current?.focus();
      setWaving(true);
      const timer = setTimeout(() => {
        setWaving(false);
      }, 5000);
      return () => clearTimeout(timer);
    } else {
      setWaving(false);
    }
  }, [open]);
  useEffect(() => { if (showLink && !linkedName) codeInput.current?.focus(); }, [showLink, linkedName]);
  useEffect(() => { if (list.current) list.current.scrollTop = list.current.scrollHeight; }, [messages, pending, open]);

  // Soporte de voz y consentimiento se leen en el cliente para no romper la hidratación.
  useEffect(() => {
    setCanDictate(Boolean(getRecognitionCtor(window as unknown as SpeechWindow)));
    setCanSpeak(canSynthesize(window));
    try {
      setConsent(hasVoiceConsent(window.localStorage));
    } catch {
      setConsent(false);
    }
  }, []);

  const stopSpeaking = useCallback(() => {
    speechToken.current++;
    try {
      window.speechSynthesis?.cancel();
    } catch {
      // navegador sin síntesis de voz
    }
    setSpeakingId(null);
  }, []);

  const stopDictation = useCallback(() => {
    recognitionToken.current++;
    const rec = recognition.current;
    recognition.current = null;
    if (rec) {
      rec.onstart = rec.onresult = rec.onerror = rec.onend = null;
      try {
        rec.abort();
      } catch {
        // ya estaba detenido
      }
    }
    setDictating(false);
    setVoiceAlert(null);
  }, []);

  // Escape cierra; Tab queda atrapado dentro del diálogo mientras está abierto.
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        stopDictation();
        stopSpeaking();
        setShowConsent(false);
        setOpen(false);
        launcher.current?.focus();
        return;
      }
      if (e.key !== "Tab") return;
      const root = dialog.current;
      if (!root) return;
      const nodes = Array.from(
        root.querySelectorAll<HTMLElement>('a[href], button:not([disabled]), input:not([disabled]), [tabindex]:not([tabindex="-1"])'),
      ).filter((el) => el.offsetParent !== null);
      if (!nodes.length) return;
      const first = nodes[0];
      const last = nodes[nodes.length - 1];
      const active = document.activeElement;
      if (e.shiftKey) {
        if (active === first || !root.contains(active)) {
          e.preventDefault();
          last.focus();
        }
      } else if (active === last) {
        e.preventDefault();
        first.focus();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, stopDictation, stopSpeaking]);

  // Exportar a PDF = diálogo de impresión del navegador sobre una vista limpia de la conversación.
  useEffect(() => {
    if (!printing) return;
    const onAfterPrint = () => {
      setPrinting(false);
      setPrintDate(null);
    };
    window.addEventListener("afterprint", onAfterPrint);
    const timer = window.setTimeout(() => window.print(), 80);
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener("afterprint", onAfterPrint);
    };
  }, [printing]);
  useEffect(() => () => {
    // Al desmontar se cortan dictado y lectura en curso.
    recognitionToken.current++;
    const rec = recognition.current;
    recognition.current = null;
    if (rec) {
      rec.onstart = rec.onresult = rec.onerror = rec.onend = null;
      try {
        rec.abort();
      } catch {
        // nada que abortar
      }
    }
    speechToken.current++;
    try {
      window.speechSynthesis?.cancel();
    } catch {
      // navegador sin síntesis de voz
    }
    if (copyTimer.current) window.clearTimeout(copyTimer.current);
    if (statusTimer.current) window.clearTimeout(statusTimer.current);
  }, []);

  /** Arranca una sesión de dictado nueva; los callbacks de sesiones viejas se ignoran por token. */
  const startDictation = async () => {
    const Ctor = getRecognitionCtor(window as unknown as SpeechWindow);
    if (!Ctor) return;
    stopSpeaking();
    stopDictation();
    if (window.isSecureContext === false) {
      setVoiceAlert("insecure");
      return;
    }
    const mine = ++recognitionToken.current;
    const permission = await queryMicPermission();
    if (mine !== recognitionToken.current) return;
    if (permission === "denied") {
      setVoiceAlert("denied");
      return;
    }
    // Sin permiso previo pedimos el micrófono para que el navegador muestre su diálogo nativo.
    if (permission !== "granted") {
      const access = await requestMicAccess();
      if (mine !== recognitionToken.current) return;
      if (access !== "granted" && access !== "unsupported") {
        setVoiceAlert(access);
        return;
      }
    }
    const base = draftRef.current;
    let rec: RecognitionLike;
    try {
      rec = new Ctor();
    } catch {
      setVoiceAlert("error");
      return;
    }
    rec.lang = voiceLang(locale);
    rec.continuous = true;
    rec.interimResults = true;
    rec.maxAlternatives = 1;
    rec.onstart = () => {
      if (mine === recognitionToken.current) setDictating(true);
    };
    rec.onresult = (event) => {
      if (mine !== recognitionToken.current) return;
      const { final, interim } = readRecognition(event);
      // Nunca se envía solo: el texto dictado solo actualiza el borrador.
      const next = joinDictation(joinDictation(base, final, CHAT_MAX_LENGTH), interim, CHAT_MAX_LENGTH);
      draftRef.current = next;
      setDraft(next);
    };
    rec.onerror = (event) => {
      if (mine !== recognitionToken.current) return;
      if (event.error === "aborted") return;
      setVoiceAlert(recognitionErrorKind(event.error) === "denied" ? "denied" : "error");
      // Algunos navegadores no disparan `end` tras un error: cerramos la sesión aquí mismo.
      recognitionToken.current++;
      recognition.current = null;
      rec.onstart = rec.onresult = rec.onerror = rec.onend = null;
      setDictating(false);
    };
    rec.onend = () => {
      if (mine !== recognitionToken.current) return;
      recognitionToken.current++;
      recognition.current = null;
      setDictating(false);
    };
    recognition.current = rec;
    try {
      rec.start();
      setDictating(true);
      announce(labels.dictating);
    } catch (err) {
      recognition.current = null;
      setDictating(false);
      const denied = isPermissionErrorName((err as { name?: string } | null)?.name);
      setVoiceAlert(denied ? "denied" : "error");
    }
  };

  const toggleDictation = () => {
    if (dictating) {
      stopDictation();
      return;
    }
    if (!consent) {
      setVoiceAlert(null);
      setShowLink(false);
      setShowExport(false);
      setShowConsent(true);
      return;
    }
    setShowConsent(false);
    void startDictation();
  };

  const allowVoice = () => {
    try {
      grantVoiceConsent(window.localStorage);
    } catch {
      // almacenamiento bloqueado: el consentimiento vale solo para esta sesión
    }
    setConsent(true);
    setShowConsent(false);
    void startDictation();
  };

  const toggleSpeak = (message: ChatMessage) => {
    if (speakingId === message.id) {
      stopSpeaking();
      return;
    }
    stopDictation();
    stopSpeaking();
    const mine = ++speechToken.current;
    try {
      const synth = window.speechSynthesis;
      if (!synth) return;
      const utterance = new SpeechSynthesisUtterance(chatPlainText(message.text));
      const lang = voiceLang(locale);
      utterance.lang = lang;
      const voice = pickVoice(synth.getVoices(), lang);
      if (voice) utterance.voice = voice;
      utterance.onend = () => {
        if (mine === speechToken.current) setSpeakingId(null);
      };
      utterance.onerror = () => {
        if (mine === speechToken.current) setSpeakingId(null);
      };
      setSpeakingId(message.id);
      synth.speak(utterance);
    } catch {
      if (mine === speechToken.current) setSpeakingId(null);
    }
  };

  const handleVote = (message: ChatMessage, value: FeedbackVote) => {
    if (votes[message.id] === value) return; // mismo voto: no se reenvía
    setVotes((v) => ({ ...v, [message.id]: value }));
    announce(labels.feedbackThanks);
    void postFeedback(value);
  };

  // Seguimientos: solo tras la última respuesta correcta, según el tema de la pregunta o de la respuesta.
  const related = useMemo(() => {
    if (pending) return [];
    const last = messages[messages.length - 1];
    if (!last || last.role !== "bot" || last.error) return [];
    let asked = "";
    for (let i = messages.length - 1; i >= 0; i--) {
      if (messages[i].role === "user") {
        asked = messages[i].text;
        break;
      }
    }
    const topic = detectTopic(asked) ?? detectTopic(last.text);
    return topic ? pickFollowUps(topic, followUps, asked, 3) : [];
  }, [messages, pending, followUps]);

  const submit = (e: SubmitEvent<HTMLFormElement>) => {
    e.preventDefault();
    const text = draft;
    stopDictation();
    stopSpeaking();
    draftRef.current = "";
    setDraft("");
    setShowExport(false);
    void send(text);
  };

  const ask = (text: string) => {
    stopDictation();
    stopSpeaking();
    setShowExport(false);
    void send(text);
    input.current?.focus();
  };

  const submitLink = async (e: SubmitEvent<HTMLFormElement>) => {
    e.preventDefault();
    setLinkError(false);
    if (await link(code.trim())) {
      setCode("");
      setShowLink(false);
    } else {
      setLinkError(true);
    }
  };

  const handleCopy = async (message: ChatMessage) => {
    const text = message.role === "bot" ? chatPlainText(message.text) : message.text;
    if (!(await copyText(text))) return;
    setCopiedId(message.id);
    announce(labels.copied);
    if (copyTimer.current) window.clearTimeout(copyTimer.current);
    copyTimer.current = window.setTimeout(() => setCopiedId(null), 1800);
  };

  const handleExport = (format: TranscriptFormat) => {
    const now = new Date();
    const content = buildTranscript(messages, { locale, format, date: now });
    downloadFile(
      transcriptFilename(locale, format, now),
      content,
      format === "md" ? "text/markdown;charset=utf-8" : "text/plain;charset=utf-8",
    );
    setShowExport(false);
    announce(labels.exported);
  };

  const closeChat = () => {
    stopDictation();
    stopSpeaking();
    setShowConsent(false);
    setOpen(false);
    launcher.current?.focus();
  };

  const resetChat = () => {
    stopDictation();
    stopSpeaking();
    setShowLink(false);
    setShowExport(false);
    setShowConsent(false);
    setCopiedId(null);
    setVotes({});
    void reset();
    input.current?.focus();
  };

  const showCounter = draft.length >= CHAT_MAX_LENGTH - 60;
  const voiceAlertCopy = voiceAlert
    ? {
        title: voiceAlert === "denied" ? labels.micDeniedTitle : voiceAlert === "insecure" ? labels.micInsecureTitle : labels.micErrorTitle,
        message: voiceAlert === "denied" ? labels.micDenied : voiceAlert === "insecure" ? labels.micInsecure : labels.micError,
      }
    : null;

  return (
    <>
      {open && (
        <div
          ref={dialog}
          id="nexus-chat-panel"
          role="dialog"
          aria-modal="true"
          aria-label={labels.title}
          className="fixed inset-0 z-[60] flex h-[100dvh] flex-col overflow-hidden bg-card motion-safe:animate-[chat-in_var(--motion-normal)_var(--motion-ease)] sm:inset-auto sm:bottom-24 sm:right-5 sm:h-auto sm:min-h-[480px] sm:max-h-[min(78dvh,620px)] sm:w-[384px] sm:rounded-4xl sm:border sm:border-border sm:shadow-lift"
        >
          <span role="status" aria-live="polite" className="sr-only">{status}</span>

          <div className="flex items-center gap-3 border-b border-border px-4 pb-3 pt-[max(0.75rem,env(safe-area-inset-top))] sm:px-5 sm:py-3">
            <span className={`grid h-9 w-9 shrink-0 place-items-center rounded-full bg-surfaceStrong ${waving ? "mascot-wave" : ""}`}>
              <Mascot pose={waving ? "wave" : "idle"} className="h-6 w-6" />
            </span>
            <div className="min-w-0">
              <p className="flex items-center gap-2 text-label font-semibold leading-5">
                <span className="truncate">Nexus Life</span>
                <span aria-hidden className="h-2 w-2 shrink-0 rounded-full bg-success" />
              </p>
              <p className="truncate text-xs leading-4 text-muted">{labels.subtitle}</p>
            </div>
            <div className="ml-auto flex shrink-0 items-center gap-0.5">
              <IconButton
                label={labels.linkTitle}
                onClick={() => { setShowExport(false); setShowLink((o) => !o); }}
                expanded={showLink}
                controls={showLink ? "nexus-link-panel" : undefined}
                className="relative"
              >
                <LinkIcon className={linkedName ? "text-brand-600" : ""} />
                {linkedName && <span aria-hidden className="absolute right-1 top-1 h-1.5 w-1.5 rounded-full bg-success" />}
              </IconButton>
              {messages.length > 0 && (
                <IconButton
                  label={labels.export}
                  onClick={() => { setShowLink(false); setShowExport((o) => !o); }}
                  expanded={showExport}
                  controls={showExport ? "nexus-export-panel" : undefined}
                  className={showExport ? "bg-surfaceStrong text-ink" : ""}
                >
                  <DownloadIcon />
                </IconButton>
              )}
              {messages.length > 0 && (
                <IconButton
                  label={labels.reset}
                  onClick={resetChat}
                >
                  <ResetIcon />
                </IconButton>
              )}
              <IconButton label={labels.close} onClick={closeChat}>
                <CloseIcon />
              </IconButton>
            </div>
          </div>

          <div
            ref={list}
            role="log"
            aria-label={labels.title}
            aria-live="polite"
            aria-relevant="additions"
            className="flex-1 space-y-3 overflow-y-auto overscroll-contain px-4 py-4 sm:px-5"
          >
            <p className={bubbleClass("bot")}>{labels.greeting}</p>
            {messages.length === 0 && (
              <>
                <div id="nexus-chat-shortcuts" role="group" aria-label={labels.suggestions} className="grid grid-cols-2 gap-2 pt-1">
                  {(showAll ? suggestions : suggestions.slice(0, featuredCount)).map((s) => (
                    <button
                      key={s}
                      type="button"
                      onClick={() => ask(s)}
                      className="inline-flex min-h-[2.5rem] items-center justify-center rounded-full border border-border bg-card px-3 text-center text-label font-medium text-ink transition-colors hover:border-brand-300 hover:bg-surfaceStrong"
                    >
                      {s}
                    </button>
                  ))}
                </div>
                {suggestions.length > featuredCount && (
                  <button
                    type="button"
                    onClick={() => setShowAll((o) => !o)}
                    aria-expanded={showAll}
                    aria-controls="nexus-chat-shortcuts"
                    className="inline-flex min-h-9 items-center gap-1.5 text-label font-semibold text-brand-700 hover:underline"
                  >
                    {showAll ? labels.less : labels.more}
                    <svg
                      width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"
                      strokeLinecap="round" strokeLinejoin="round" aria-hidden
                      className={`transition-transform motion-reduce:transition-none ${showAll ? "rotate-180" : ""}`}
                    >
                      <path d="M6 9l6 6 6-6" />
                    </svg>
                  </button>
                )}
              </>
            )}
            {messages.map((m, index) => {
              const isLastBot = m.role === "bot" && index === messages.length - 1;
              const time = formatChatTime(m.at, locale);
              const copied = copiedId === m.id;
              return (
                <div key={m.id} className="group flex flex-col">
                  <p className={bubbleClass(m.role)}>
                    {m.error ? (
                      <span className="text-danger" role="alert">{m.text}</span>
                    ) : m.role === "bot" ? (
                      <RichBotText text={m.text} />
                    ) : (
                      m.text
                    )}
                  </p>
                  <div className={`mt-1 flex min-h-7 flex-wrap items-center gap-0.5 ${m.role === "user" ? "justify-end" : ""}`}>
                    {time && (
                      <time dateTime={m.at ? new Date(m.at).toISOString() : undefined} className="px-1 text-xs tabular-nums text-muted">
                        {time}
                      </time>
                    )}
                    {m.role === "bot" && (
                      <div
                        className={`flex items-center gap-0.5 ${
                          m.error ? "" : "sm:opacity-0 sm:transition-opacity sm:duration-150 sm:group-hover:opacity-100 sm:group-focus-within:opacity-100"
                        }`}
                      >
                        {!m.error && (
                          <MetaAction
                            label={copied ? labels.copied : labels.copy}
                            icon={copied ? <CheckIcon /> : <CopyIcon />}
                            onClick={() => void handleCopy(m)}
                          />
                        )}
                        {!m.error && canSpeak && (
                          <MetaAction
                            label={speakingId === m.id ? labels.stopSpeaking : labels.listen}
                            icon={speakingId === m.id ? <StopIcon /> : <SpeakerIcon />}
                            pressed={speakingId === m.id}
                            onClick={() => toggleSpeak(m)}
                          />
                        )}
                        {!m.error && (
                          <>
                            <VoteAction
                              label={labels.helpful}
                              pressed={votes[m.id] === "up"}
                              onClick={() => handleVote(m, "up")}
                            >
                              <ThumbUpIcon />
                            </VoteAction>
                            <VoteAction
                              label={labels.notHelpful}
                              pressed={votes[m.id] === "down"}
                              onClick={() => handleVote(m, "down")}
                            >
                              <ThumbDownIcon />
                            </VoteAction>
                          </>
                        )}
                        {isLastBot && !pending && (
                          <MetaAction label={labels.retry} icon={<RetryIcon />} onClick={() => void retry()} />
                        )}
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
            {pending && (
              <p className={`${bubbleClass("bot")} inline-flex items-center gap-1`}>
                <span className="chat-dot h-1.5 w-1.5 rounded-full bg-muted" />
                <span className="chat-dot h-1.5 w-1.5 rounded-full bg-muted" />
                <span className="chat-dot h-1.5 w-1.5 rounded-full bg-muted" />
                <span className="sr-only">{labels.thinking}</span>
              </p>
            )}
          </div>

          {related.length > 0 && (
            <div role="group" aria-label={labels.followUps} className="flex flex-wrap gap-2 border-t border-border px-4 py-3 sm:px-5">
              {related.map((s) => (
                <button
                  key={s}
                  type="button"
                  disabled={pending}
                  onClick={() => ask(s)}
                  className="inline-flex min-h-8 items-center rounded-full border border-border bg-card px-3 text-left text-xs font-medium text-ink transition-colors hover:border-brand-300 hover:bg-surfaceStrong disabled:opacity-50"
                >
                  {s}
                </button>
              ))}
            </div>
          )}

          {showLink && (
            <div id="nexus-link-panel" className="border-t border-border px-4 py-3 sm:px-5">
              {linkedName ? (
                <div className="flex items-center justify-between gap-3">
                  <p className="text-label">
                    <span className="font-semibold">{labels.linked}</span>{" "}
                    <span className="text-muted">{linkedName}</span>
                  </p>
                  <button type="button" onClick={() => void unlink()} className={buttonStyles("ghost")}>
                    {labels.unlink}
                  </button>
                </div>
              ) : (
                <form onSubmit={submitLink}>
                  <label htmlFor="nexus-link-code" className="sr-only">{labels.linkPlaceholder}</label>
                  <div className="flex gap-2">
                    <input
                      ref={codeInput}
                      id="nexus-link-code"
                      value={code}
                      onChange={(e) => setCode(e.target.value)}
                      inputMode="numeric"
                      autoComplete="one-time-code"
                      maxLength={6}
                      placeholder={labels.linkPlaceholder}
                      className="min-h-11 min-w-0 flex-1 rounded-control bg-surfaceStrong px-3 text-label"
                    />
                    <button type="submit" disabled={code.length !== 6} className={`${buttonStyles("primary")} disabled:opacity-50`}>
                      {labels.linkButton}
                    </button>
                  </div>
                  {linkError && <p role="alert" className="mt-2 text-label text-danger">{labels.linkError}</p>}
                </form>
              )}
            </div>
          )}

          {showExport && (
            <div id="nexus-export-panel" className="border-t border-border px-4 py-3 sm:px-5">
              <p className="mb-2 text-xs leading-4 text-muted">{labels.exportHint}</p>
              <div className="flex flex-col gap-2">
                <button type="button" onClick={() => handleExport("txt")} className={`${buttonStyles("secondary")} w-full`}>
                  {labels.exportTxt}
                </button>
                <button type="button" onClick={() => handleExport("md")} className={`${buttonStyles("secondary")} w-full`}>
                  {labels.exportMd}
                </button>
                <button
                  type="button"
                  onClick={() => { setShowExport(false); setPrintDate(new Date()); setPrinting(true); }}
                  className={`${buttonStyles("secondary")} w-full`}
                >
                  {labels.exportPdf}
                </button>
              </div>
            </div>
          )}

          {showConsent && (
            <div
              id="nexus-voice-consent"
              role="group"
              aria-label={labels.voiceTitle}
              className="border-t border-border px-4 py-3 sm:px-5"
            >
              <p className="text-label font-semibold">{labels.voiceTitle}</p>
              <p className="mt-1 text-xs leading-4 text-muted">{labels.voiceNote}</p>
              <div className="mt-2 flex flex-wrap gap-2">
                <button type="button" onClick={allowVoice} className={buttonStyles("primary")}>
                  {labels.voiceAllow}
                </button>
                <button type="button" onClick={() => setShowConsent(false)} className={buttonStyles("ghost")}>
                  {labels.voiceCancel}
                </button>
              </div>
            </div>
          )}

          {voiceAlert && voiceAlertCopy && (
            <div className="border-t border-border px-4 py-3 sm:px-5">
              <div
                id="nexus-voice-alert"
                role="alert"
                className="flex items-start gap-3 rounded-2xl border border-border bg-card p-3 shadow-card"
              >
                <span aria-hidden className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-danger/10 text-danger">
                  <AlertIcon />
                </span>
                <div className="min-w-0 flex-1">
                  <p className="text-label font-semibold leading-5 text-ink">{voiceAlertCopy.title}</p>
                  <p className="mt-0.5 text-xs leading-4 text-muted">{voiceAlertCopy.message}</p>
                  <div className="mt-2.5 flex flex-wrap gap-2">
                    {voiceAlert !== "insecure" && (
                      <button type="button" onClick={() => void startDictation()} className={buttonStyles("primary")}>
                        {labels.micRetry}
                      </button>
                    )}
                    <button type="button" onClick={() => setVoiceAlert(null)} className={buttonStyles("ghost")}>
                      {labels.dismiss}
                    </button>
                  </div>
                </div>
              </div>
            </div>
          )}

          <form onSubmit={submit} className="border-t border-border p-3 pb-[max(0.75rem,env(safe-area-inset-bottom))]">
            <div className="flex items-end gap-1 rounded-2xl border border-border bg-surfaceSoft p-1.5 pl-4 transition-colors focus-within:border-brand-300 focus-within:ring-2 focus-within:ring-brand-300/30">
              <input
                ref={input}
                value={draft}
                onChange={(e) => { draftRef.current = e.target.value; setDraft(e.target.value); }}
                maxLength={CHAT_MAX_LENGTH}
                placeholder={labels.placeholder}
                aria-label={labels.placeholder}
                enterKeyHint="send"
                className="min-h-[2.5rem] min-w-0 flex-1 bg-transparent text-base text-ink placeholder:text-muted focus-visible:outline-none sm:text-label"
              />
              {canDictate && (
                <button
                  type="button"
                  onClick={toggleDictation}
                  aria-label={dictating ? labels.stopDictation : labels.dictate}
                  aria-pressed={dictating}
                  title={dictating ? labels.stopDictation : labels.dictate}
                  className={`grid h-10 w-10 shrink-0 place-items-center rounded-full transition-colors ${
                    dictating
                      ? "bg-brand-50 text-brand-700 motion-safe:animate-pulse"
                      : "text-muted hover:bg-surfaceStrong hover:text-ink"
                  }`}
                >
                  <MicIcon />
                </button>
              )}
              <button
                type="submit"
                disabled={pending || !draft.trim()}
                aria-label={labels.send}
                title={labels.send}
                className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-brand-600 text-white transition hover:brightness-110 disabled:bg-surfaceStrong disabled:text-muted disabled:hover:brightness-100"
              >
                <SendIcon />
              </button>
            </div>
            <div className="mt-2 flex items-start justify-between gap-3 px-1 text-xs leading-4 text-muted">
              <p>
                {labels.aiNote}{" "}
                <a
                  href="#privacy"
                  onClick={() => { setOpen(false); launcher.current?.focus(); }}
                  className="font-medium text-brand-700 underline underline-offset-2 hover:text-ink"
                >
                  {labels.privacy}
                </a>
              </p>
              {showCounter && <span className="shrink-0 tabular-nums">{draft.length}/{CHAT_MAX_LENGTH}</span>}
            </div>
          </form>
        </div>
      )}

      {open && printing && printDate && typeof document !== "undefined" && createPortal(
        <div className="nexus-print" aria-hidden="true">
          <h1>{printCopy.title}</h1>
          <p className="print-date">{printCopy.generated} {formatChatDate(printDate, locale)}</p>
          {messages.filter((m) => !m.error && m.text.trim()).map((m) => {
            const time = formatChatTime(m.at, locale);
            return (
              <div key={m.id} className="print-msg">
                <div className="print-meta">
                  <strong>{m.role === "user" ? printCopy.you : printCopy.bot}</strong>{time ? ` · ${time}` : ""}
                </div>
                <div className="print-bubble">{m.role === "bot" ? chatPlainText(m.text) : m.text}</div>
              </div>
            );
          })}
        </div>,
        document.body,
      )}

      <button
        ref={launcher}
        type="button"
        aria-expanded={open}
        aria-controls={open ? "nexus-chat-panel" : undefined}
        aria-label={open ? labels.close : labels.open}
        onClick={() => {
          if (open) {
            stopDictation();
            stopSpeaking();
            setShowConsent(false);
          }
          setOpen((o) => !o);
        }}
        className={`fixed right-5 bottom-[max(1.25rem,env(safe-area-inset-bottom))] z-40 h-14 w-14 place-items-center rounded-full bg-brand-600 text-white shadow-lift transition hover:brightness-110 ${open ? "hidden sm:grid" : "grid"}`}
      >
        <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
          {open ? <path d="M6 6l12 12M18 6L6 18" /> : <path d="M21 12a8 8 0 0 1-11.6 7.1L4 20l1-4.6A8 8 0 1 1 21 12z" />}
        </svg>
      </button>
    </>
  );
}
