/** Marca de Nexus Life: monograma geométrico + wordmark, sin imágenes externas. */
export default function Logo({ className = "" }: { className?: string }) {
  return (
    <span className={`inline-flex select-none items-center gap-2.5 ${className}`}>
      <span
        aria-hidden
        className="grid h-9 w-9 place-items-center rounded-[11px] bg-brand-600 text-white shadow-[0_1px_2px_rgba(15,23,42,0.12),0_6px_16px_rgba(37,99,235,0.24)]"
      >
        <svg width="18" height="18" viewBox="0 0 18 18" fill="none">
          <path
            d="M4.25 13.75V4.25L13.75 13.75V4.25"
            stroke="currentColor"
            strokeWidth="2.1"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      </span>
      <span className="text-[1.0625rem] font-bold tracking-[-0.025em] text-ink">Nexus Life</span>
    </span>
  );
}
