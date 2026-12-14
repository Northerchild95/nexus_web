"use client";
import { useEffect, useRef, useState, type ReactNode, type SubmitEvent } from "react";
import { useChat } from "@/hooks/useChat";
import { CHAT_MAX_LENGTH } from "@/config/chat";
import Mascot from "@/components/ui/Mascot";
import { buttonStyles } from "@/components/ui/button";
import { bubbleClass } from "./bubble";

export type ChatLabels = {
  open: string; close: string; title: string; greeting: string; suggestions: string;
  placeholder: string; send: string; reset: string; thinking: string; error: string; rateLimited: string;
  linkTitle: string; linkPlaceholder: string; linkButton: string; linkError: string; linked: string; unlink: string;
  more: string; less: string;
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

export default function ChatWidget({ locale, labels, suggestions, featuredCount = 4 }: {
  locale: string;
  labels: ChatLabels;
  suggestions: string[];
  /** Atajos visibles al abrir; el resto se despliega con “Ver todas las opciones”. */
  featuredCount?: number;
}) {
  const [open, setOpen] = useState(false);
  const [waving, setWaving] = useState(false);
  const [draft, setDraft] = useState("");
  const [code, setCode] = useState("");
  const [linkError, setLinkError] = useState(false);
  const [showLink, setShowLink] = useState(false);
  const [showAll, setShowAll] = useState(false);
  const { messages, pending, send, reset, linkedName, link, unlink } = useChat(locale, {
    error: labels.error, rateLimited: labels.rateLimited, linked: labels.linked,
  });
  const input = useRef<HTMLInputElement>(null);
  const list = useRef<HTMLDivElement>(null);
  const launcher = useRef<HTMLButtonElement>(null);
  const codeInput = useRef<HTMLInputElement>(null);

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
        <div
          id="nexus-chat-panel"
          role="dialog"
          aria-label={labels.title}
          className="fixed inset-0 z-[60] flex h-[100dvh] flex-col overflow-hidden bg-card motion-safe:animate-[chat-in_var(--motion-normal)_var(--motion-ease)] sm:inset-auto sm:bottom-24 sm:right-5 sm:h-auto sm:min-h-[480px] sm:max-h-[min(78dvh,620px)] sm:w-[384px] sm:rounded-4xl sm:border sm:border-border sm:shadow-lift"
        >
          <div className="flex items-center gap-3 border-b border-border px-4 pb-3 pt-[max(0.75rem,env(safe-area-inset-top))] sm:px-5 sm:py-3">
            <span className={`grid h-9 w-9 shrink-0 place-items-center rounded-full bg-surfaceStrong ${waving ? "mascot-wave" : ""}`}>
              <Mascot pose={waving ? "wave" : "idle"} className="h-6 w-6" />
            </span>
            <p className="min-w-0 truncate text-label font-semibold">Nexus Life</p>
            <span aria-hidden className="h-2 w-2 shrink-0 rounded-full bg-success" />
            <div className="ml-auto flex items-center gap-0.5">
              <IconButton
                label={labels.linkTitle}
                onClick={() => setShowLink((o) => !o)}
                expanded={showLink}
                controls={showLink ? "nexus-link-panel" : undefined}
                className="relative"
              >
                <LinkIcon className={linkedName ? "text-brand-600" : ""} />
                {linkedName && <span aria-hidden className="absolute right-1 top-1 h-1.5 w-1.5 rounded-full bg-success" />}
              </IconButton>
              {messages.length > 0 && (
                <IconButton label={labels.reset} onClick={() => { setShowLink(false); void reset(); }}>
                  <ResetIcon />
                </IconButton>
              )}
              <IconButton label={labels.close} onClick={() => { setOpen(false); launcher.current?.focus(); }}>
                <CloseIcon />
              </IconButton>
            </div>
          </div>

          <div
            ref={list}
            role="log"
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
                      onClick={() => void send(s)}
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
            {messages.map((m) => (
              <p key={m.id} className={bubbleClass(m.role)}>
                {m.error ? <span className="text-danger">{m.text}</span> : m.text}
              </p>
            ))}
            {pending && (
              <p className={`${bubbleClass("bot")} inline-flex items-center gap-1`}>
                <span className="chat-dot h-1.5 w-1.5 rounded-full bg-muted" />
                <span className="chat-dot h-1.5 w-1.5 rounded-full bg-muted" />
                <span className="chat-dot h-1.5 w-1.5 rounded-full bg-muted" />
                <span className="sr-only">{labels.thinking}</span>
              </p>
            )}
          </div>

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

          <form onSubmit={submit} className="border-t border-border p-3 pb-[max(0.75rem,env(safe-area-inset-bottom))]">
            <div className="flex items-end gap-1 rounded-2xl border border-border bg-surfaceSoft p-1.5 pl-4 transition-colors focus-within:border-brand-300 focus-within:ring-2 focus-within:ring-brand-300/30">
              <input
                ref={input}
                value={draft}
                onChange={(e) => setDraft(e.target.value)}
                maxLength={CHAT_MAX_LENGTH}
                placeholder={labels.placeholder}
                aria-label={labels.placeholder}
                enterKeyHint="send"
                className="min-h-[2.5rem] min-w-0 flex-1 bg-transparent text-base text-ink placeholder:text-muted focus-visible:outline-none sm:text-label"
              />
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
          </form>
        </div>
      )}

      <button
        ref={launcher}
        type="button"
        aria-expanded={open}
        aria-controls={open ? "nexus-chat-panel" : undefined}
        aria-label={open ? labels.close : labels.open}
        onClick={() => setOpen((o) => !o)}
        className={`fixed right-5 bottom-[max(1.25rem,env(safe-area-inset-bottom))] z-40 h-14 w-14 place-items-center rounded-full bg-brand-600 text-white shadow-lift transition hover:brightness-110 ${open ? "hidden sm:grid" : "grid"}`}
      >
        <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
          {open ? <path d="M6 6l12 12M18 6L6 18" /> : <path d="M21 12a8 8 0 0 1-11.6 7.1L4 20l1-4.6A8 8 0 1 1 21 12z" />}
        </svg>
      </button>
    </>
  );
}
