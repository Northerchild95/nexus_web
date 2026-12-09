"use client";
import { useEffect, useRef, useState, type SubmitEvent } from "react";
import { useChat } from "@/hooks/useChat";
import { CHAT_MAX_LENGTH } from "@/config/chat";
import { buttonStyles } from "@/components/ui/button";

export type ChatLabels = {
  open: string; close: string; title: string; greeting: string; suggestions: string;
  placeholder: string; send: string; reset: string; thinking: string; error: string; rateLimited: string;
  linkTitle: string; linkPlaceholder: string; linkButton: string; linkError: string; linked: string; unlink: string;
};

const bubble = "max-w-[85%] rounded-2xl px-4 py-2.5 text-label";

export default function ChatWidget({ locale, labels, suggestions }: { locale: string; labels: ChatLabels; suggestions: string[] }) {
  const [open, setOpen] = useState(false);
  const [draft, setDraft] = useState("");
  const [code, setCode] = useState("");
  const [linkError, setLinkError] = useState(false);
  const [showLink, setShowLink] = useState(false);
  const { messages, pending, send, reset, linkedName, link, unlink } = useChat(locale, {
    error: labels.error, rateLimited: labels.rateLimited, linked: labels.linked,
  });
  const input = useRef<HTMLInputElement>(null);
  const list = useRef<HTMLDivElement>(null);
  const launcher = useRef<HTMLButtonElement>(null);

  useEffect(() => { if (open) input.current?.focus(); }, [open]);
  useEffect(() => { if (list.current) list.current.scrollTop = list.current.scrollHeight; }, [messages, pending, open]);
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") { setOpen(false); launcher.current?.focus(); }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  const submit = (e: SubmitEvent<HTMLFormElement>) => {
    e.preventDefault();
    const text = draft;
    setDraft("");
    void send(text);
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

  return (
    <>
      {open && (
        <div role="dialog" aria-label={labels.title}
          className="fixed inset-x-4 bottom-24 z-40 flex max-h-[min(70vh,540px)] flex-col overflow-hidden rounded-4xl border border-border bg-card shadow-lift motion-safe:animate-[chat-in_var(--motion-normal)_var(--motion-ease)] sm:inset-x-auto sm:right-5 sm:w-[380px]">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border px-5 py-3">
            <p className="font-bold">{labels.title}</p>
            <div className="flex flex-wrap items-center gap-1">
              {linkedName ? (
                <>
                  <span className="text-label text-muted">{linkedName}</span>
                  <button type="button" onClick={() => void unlink()} className={buttonStyles("ghost")}>
                    {labels.unlink}
                  </button>
                </>
              ) : (
                <button type="button" aria-expanded={showLink} onClick={() => setShowLink((o) => !o)} className={buttonStyles("ghost")}>
                  {labels.linkTitle}
                </button>
              )}
              {messages.length > 0 && (
                <button type="button" onClick={reset} className={buttonStyles("ghost")}>
                  {labels.reset}
                </button>
              )}
            </div>
          </div>

          <div ref={list} role="log" aria-live="polite" className="flex-1 space-y-3 overflow-y-auto px-5 py-4">
            <p className={`${bubble} bg-surfaceStrong`}>{labels.greeting}</p>
            {messages.length === 0 && (
              <div role="group" aria-label={labels.suggestions} className="flex flex-wrap gap-2 pt-1">
                {suggestions.map((s) => (
                  <button key={s} type="button" onClick={() => void send(s)}
                    className={buttonStyles("secondary")}>
                    {s}
                  </button>
                ))}
              </div>
            )}
            {messages.map((m) => (
              <p key={m.id} className={`${bubble} ${m.role === "user" ? "ml-auto bg-brand-600 text-white" : "bg-surfaceStrong"}`}>{m.text}</p>
            ))}
            {pending && <p className={`${bubble} bg-surfaceStrong text-muted`}>{labels.thinking}</p>}
          </div>

          {showLink && !linkedName && (
            <form onSubmit={submitLink} className="border-t border-border px-3 py-2">
              <label htmlFor="nexus-link-code" className="sr-only">{labels.linkPlaceholder}</label>
              <div className="flex gap-2">
                <input id="nexus-link-code" value={code} onChange={(e) => setCode(e.target.value)}
                  inputMode="numeric" autoComplete="one-time-code" maxLength={6}
                  placeholder={labels.linkPlaceholder}
                  className="min-h-11 min-w-0 flex-1 rounded-control bg-surfaceStrong px-3 text-label" />
                <button type="submit" disabled={code.length !== 6} className={`${buttonStyles("primary")} disabled:opacity-50`}>
                  {labels.linkButton}
                </button>
              </div>
              {linkError && <p role="alert" className="mt-2 text-label text-danger">{labels.linkError}</p>}
            </form>
          )}

          <form onSubmit={submit} className="flex gap-2 border-t border-border p-3">
            <input ref={input} value={draft} onChange={(e) => setDraft(e.target.value)} maxLength={CHAT_MAX_LENGTH}
              placeholder={labels.placeholder} aria-label={labels.placeholder}
              className="min-h-11 min-w-0 flex-1 rounded-full bg-surfaceStrong px-4 text-label placeholder:text-muted" />
            <button type="submit" disabled={pending || !draft.trim()}
              className={`${buttonStyles("primary")} disabled:opacity-50`}>
              {labels.send}
            </button>
          </form>
        </div>
      )}

      <button ref={launcher} type="button" aria-expanded={open} aria-label={open ? labels.close : labels.open}
        onClick={() => setOpen((o) => !o)}
        className="fixed bottom-5 right-5 z-40 grid h-14 w-14 place-items-center rounded-full bg-brand-600 text-white shadow-lift">
        <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
          {open ? <path d="M6 6l12 12M18 6L6 18" /> : <path d="M21 12a8 8 0 0 1-11.6 7.1L4 20l1-4.6A8 8 0 1 1 21 12z" />}
        </svg>
      </button>
    </>
  );
}
