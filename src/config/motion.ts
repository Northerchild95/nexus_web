/** Fuente única del movimiento: duraciones en ms, curva, stagger y desplazamiento de entrada. */
export const MOTION = {
  duration: { fast: 150, normal: 250, slow: 400 },
  ease: "cubic-bezier(0.22, 1, 0.36, 1)",
  stagger: 60,
  offset: 12,
} as const;
