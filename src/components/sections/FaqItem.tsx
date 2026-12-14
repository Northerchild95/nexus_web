"use client";
import { useState } from "react";
import { FAQ_ANIMATION_MS, FAQ_EASING } from "@/config/ui";

/**
 * Acordeón animado: la altura transiciona con grid-template-rows (0fr → 1fr), que funciona en todos los
 * navegadores y no necesita medir el contenido. El texto sigue en el HTML (SEO) pero queda inerte al cerrarse.
 */
export default function FaqItem({ id, question, answer }: { id: string; question: string; answer: string }) {
  const [open, setOpen] = useState(false);
  const timing = { transitionDuration: `${FAQ_ANIMATION_MS}ms`, transitionTimingFunction: FAQ_EASING };
  return (
    <div className="py-5">
      <h3>
        <button
          type="button"
          id={`${id}-button`}
          aria-expanded={open}
          aria-controls={`${id}-panel`}
          onClick={() => setOpen((o) => !o)}
          className="flex min-h-12 w-full items-center justify-between gap-4 text-left text-lg font-semibold"
        >
          {question}
          <span
            aria-hidden
            style={timing}
            className={`grid h-8 w-8 shrink-0 place-items-center rounded-full border border-border bg-surfaceSoft text-muted transition-transform motion-reduce:transition-none ${open ? "rotate-45" : ""}`}
          >
            <svg width="14" height="14" viewBox="0 0 14 14" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round">
              <path d="M7 1v12M1 7h12" />
            </svg>
          </span>
        </button>
      </h3>
      <div
        id={`${id}-panel`}
        role="region"
        aria-labelledby={`${id}-button`}
        inert={!open}
        style={{ ...timing, gridTemplateRows: open ? "1fr" : "0fr" }}
        className={`grid transition-[grid-template-rows,opacity] motion-reduce:transition-none ${open ? "opacity-100" : "opacity-0"}`}
      >
        <div className="overflow-hidden">
          <p className="whitespace-pre-line pt-3 text-body text-muted">{answer}</p>
        </div>
      </div>
    </div>
  );
}
