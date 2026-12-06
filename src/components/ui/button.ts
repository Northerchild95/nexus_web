/** Estilo único para cada acción. Centraliza tamaño mínimo, foco y estados. */
export type ButtonVariant = "primary" | "secondary" | "ghost";
export type ButtonSize = "md" | "lg";

const BASE = "inline-flex items-center justify-center rounded-control font-semibold transition-[filter,background-color] motion-reduce:transition-none";

const VARIANTS: Record<ButtonVariant, string> = {
  // brightness funciona igual en claro y oscuro; un hover con brand-700 rompería el contraste en oscuro.
  primary: "bg-brand-600 text-white shadow-lift hover:brightness-110",
  secondary: "bg-surfaceStrong text-ink hover:bg-border",
  ghost: "text-brand-700 hover:bg-surfaceStrong",
};

const SIZES: Record<ButtonSize, string> = {
  md: "min-h-11 px-4 text-label",
  lg: "min-h-12 px-6 text-label",
};

export function buttonStyles(variant: ButtonVariant = "primary", size: ButtonSize = "md"): string {
  return `${BASE} ${VARIANTS[variant]} ${SIZES[size]}`;
}
