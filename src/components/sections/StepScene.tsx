import Mascot from "@/components/ui/Mascot";

const BARS = [38, 58, 46, 72, 60, 88];

/** Ilustración de cada paso de “Cómo funciona”. Decorativa y reutilizable en claro/oscuro. */
export default function StepScene({ step }: { step: "capture" | "focus" | "review" }) {
  return (
    <div
      aria-hidden
      className="relative aspect-[5/3] overflow-hidden rounded-card border border-border bg-brand-50 dark:bg-surface"
    >
      {step === "capture" && (
        <div className="absolute inset-0 flex items-center justify-center gap-4 p-4">
          <div className="-rotate-6 rounded-2xl border border-border bg-card p-3 shadow-card">
            <span className="grid h-6 w-6 place-items-center rounded-full bg-brand-600 text-white">
              <svg width="11" height="11" viewBox="0 0 12 12" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
                <path d="M6 1.5v9M1.5 6h9" />
              </svg>
            </span>
            <span className="mt-3 block space-y-1.5">
              <span className="block h-1.5 w-20 rounded-full bg-surfaceStrong" />
              <span className="block h-1.5 w-14 rounded-full bg-surfaceStrong" />
              <span className="block h-1.5 w-16 rounded-full bg-surfaceStrong" />
            </span>
          </div>
          <Mascot pose="wave" className="h-24 w-auto" />
        </div>
      )}

      {step === "focus" && (
        <div className="absolute inset-0 flex items-center justify-center gap-5 p-4">
          <Mascot pose="think" className="h-20 w-auto" />
          <div className="relative h-28 w-28">
            <svg viewBox="0 0 120 120" className="h-28 w-28 -rotate-90">
              <circle cx="60" cy="60" r="48" fill="none" strokeWidth="10" className="stroke-brand-100" />
              <circle
                cx="60" cy="60" r="48" fill="none" strokeWidth="10" strokeLinecap="round"
                className="stroke-brand-600"
                strokeDasharray={2 * Math.PI * 48}
                strokeDashoffset={2 * Math.PI * 48 * 0.35}
              />
            </svg>
            <p className="absolute inset-0 grid place-items-center text-base font-bold tabular-nums">25:00</p>
          </div>
        </div>
      )}

      {step === "review" && (
        <div className="absolute inset-0 flex items-center justify-center gap-5 p-4">
          <div className="flex h-24 items-end gap-1.5">
            {BARS.map((height, index) => (
              <span
                key={index}
                className={`w-3 rounded-t-md ${index === BARS.length - 1 ? "bg-brand-600" : "bg-brand-600/25"}`}
                style={{ height: `${height}%` }}
              />
            ))}
          </div>
          <Mascot pose="celebrate" className="h-20 w-auto" />
        </div>
      )}
    </div>
  );
}
