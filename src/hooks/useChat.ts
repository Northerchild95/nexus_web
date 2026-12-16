"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { deleteLink, postChat, postLink, toHistory } from "@/lib/chatClient";
import { clearChat, loadChat, saveChat, type PersistedMessage } from "@/lib/chatStorage";

export type ChatMessage = PersistedMessage & { error?: boolean };

/** Lee la conversación guardada solo en el navegador; en el servidor siempre empieza vacía. */
function loadInitial(locale: string): ChatMessage[] {
  if (typeof window === "undefined") return [];
  try {
    return loadChat(window.localStorage, locale);
  } catch {
    return [];
  }
}

/**
 * Estado del chat: mensajes con memoria (se envía el historial reciente), errores traducidos,
 * reintento de la última respuesta, reinicio y copia local para no perder la charla al recargar.
 * El panel solo se pinta al abrirse, así que leer localStorage al montar no rompe la hidratación.
 */
export function useChat(locale: string, labels: { error: string; rateLimited: string; linked: string }) {
  const [messages, setMessages] = useState<ChatMessage[]>(() => loadInitial(locale));
  const [pending, setPending] = useState(false);
  const [linkedName, setLinkedName] = useState<string | null>(null);
  const current = useRef<ChatMessage[]>(messages); // copia síncrona para armar el historial sin depender del render
  const nextId = useRef(messages.reduce((max, m) => Math.max(max, m.id), 0) + 1);
  const epoch = useRef(0); // invalida respuestas que llegan después de reiniciar
  const localeRef = useRef(locale);

  useEffect(() => {
    localeRef.current = locale;
  }, [locale]);

  const apply = (fn: (m: ChatMessage[]) => ChatMessage[]) => {
    current.current = fn(current.current);
    setMessages(current.current);
    saveChat(window.localStorage, localeRef.current, current.current);
  };

  const finish = useCallback(
    (result: Awaited<ReturnType<typeof postChat>>) => {
      const reply = result.ok ? result.reply : result.reason === "rate_limited" ? labels.rateLimited : labels.error;
      apply((m) => [...m, { id: nextId.current++, role: "bot", text: reply, error: !result.ok, at: Date.now() }]);
      setPending(false);
    },
    [labels.error, labels.rateLimited],
  );

  const send = useCallback(
    async (raw: string) => {
      const text = raw.trim();
      if (!text || pending) return;
      const mine = epoch.current;
      apply((m) => [...m, { id: nextId.current++, role: "user", text, at: Date.now() }]);
      setPending(true);
      const result = await postChat(toHistory(current.current), localeRef.current);
      if (mine !== epoch.current) return;
      finish(result);
    },
    [pending, finish],
  );

  /** Repite la última respuesta (o el error) sin duplicar la pregunta del usuario. */
  const retry = useCallback(async () => {
    if (pending) return;
    const last = current.current[current.current.length - 1];
    if (!last || last.role !== "bot") return;
    const mine = epoch.current;
    apply((m) => m.slice(0, -1));
    setPending(true);
    const result = await postChat(toHistory(current.current), localeRef.current);
    if (mine !== epoch.current) return;
    finish(result);
  }, [pending, finish]);

  const reset = useCallback(() => {
    epoch.current++;
    apply(() => []);
    clearChat(window.localStorage, localeRef.current);
    setPending(false);
  }, []);

  const link = useCallback(
    async (code: string) => {
      const result = await postLink(code);
      if (!result.ok) return false;
      setLinkedName(result.name ?? labels.linked);
      return true;
    },
    [labels.linked],
  );

  const unlink = useCallback(async () => {
    const ok = await deleteLink();
    if (ok) setLinkedName(null);
    return ok;
  }, []);

  return { messages, pending, send, retry, reset, linkedName, link, unlink };
}
