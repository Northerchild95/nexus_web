"use client";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { MOTION } from "@/config/motion";
import { useReducedMotion } from "@/hooks/useReducedMotion";

/**
 * Entrada sutil al hacer scroll. El HTML inicial es visible (SEO y sin JS); tras hidratar,
 * solo se ocultan los bloques que aún están por debajo del viewport y se revelan una vez.
 * Con `prefers-reduced-motion` no se anima nada.
 */
export default function Reveal({ children, className = "", delay = 0 }: {
  children: ReactNode;
  className?: string;
  delay?: number;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const reduced = useReducedMotion();
  const [hidden, setHidden] = useState(false);

  useEffect(() => {
    if (reduced) {
      // oxlint-disable-next-line react/set-state-in-effect -- depende del DOM tras montar, no del render
      setHidden(false);
      return;
    }
    const el = ref.current;
    if (!el || typeof IntersectionObserver === "undefined") return;

    // Lo que ya está a la vista no se oculta: así no hay parpadeo en la primera pantalla.
    if (el.getBoundingClientRect().top < window.innerHeight * 1.05) return;

    setHidden(true);
    const io = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          setHidden(false);
          io.disconnect();
        }
      },
      { threshold: 0.12, rootMargin: "0px 0px -8% 0px" },
    );
    io.observe(el);
    return () => io.disconnect();
  }, [reduced]);

  return (
    <div
      ref={ref}
      className={`motion-safe:transition-[opacity,transform] motion-reduce:transition-none ${className}`}
      style={{
        opacity: hidden ? 0 : 1,
        transform: hidden ? `translateY(${MOTION.offset}px)` : "none",
        transitionDuration: `${MOTION.duration.slow}ms`,
        transitionTimingFunction: MOTION.ease,
        transitionDelay: `${delay}ms`,
      }}
    >
      {children}
    </div>
  );
}
