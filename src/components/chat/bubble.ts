export type ChatRole = "user" | "bot";

/**
 * Estilo único de burbuja para el widget real y la tarjeta de “Pregúntale a Nexus”.
 * La esquina inferior se aprieta hacia el lado del autor para dar dirección sin ruido.
 */
export function bubbleClass(role: ChatRole, className = ""): string {
  // w-fit evita que un <p> de bloque se estire al 85 % cuando el texto es corto.
  const base = "w-fit max-w-[85%] whitespace-pre-line break-words rounded-2xl px-4 py-2.5 text-label leading-6";
  const side =
    role === "user"
      ? "ml-auto rounded-br-md bg-brand-600 text-white"
      : "rounded-bl-md bg-surfaceStrong text-ink";
  return `${base} ${side} ${className}`.trim();
}
