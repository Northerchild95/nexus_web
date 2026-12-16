type Pose = "idle" | "wave" | "think" | "celebrate" | "build" | "flag";
type Tone = "brand" | "neutral";

const ARMS: Record<Pose, { left: string; right: string; hand?: { cx: number; cy: number } }> = {
  idle: {
    left: "M32 88q-10 2-12 12",
    right: "M88 88q10 2 12 12",
  },
  wave: {
    left: "M32 88q-10 2-12 12",
    right: "M88 84q18-6 24-26",
    hand: { cx: 112, cy: 56 },
  },
  think: {
    left: "M32 88q-10 2-12 12",
    right: "M88 88q-6-12-16-14",
    hand: { cx: 70, cy: 72 },
  },
  celebrate: {
    left: "M32 86q-14-8-16-20",
    right: "M88 86q14-8 16-20",
    hand: { cx: 16, cy: 62 },
  },
  build: {
    left: "M32 88q-10 2-12 12",
    right: "M88 86q14-2 20-24",
    hand: { cx: 108, cy: 62 },
  },
  flag: {
    left: "M32 86q-14-4-20-24",
    right: "M88 88q10 2 12 12",
  },
};

/**
 * Mascota de Nexus Life: un robot pequeño, dibujado en SVG y con un solo azul.
 * Es decorativa por defecto; pasa `label` cuando aporte información.
 * `tone="neutral"` lo pinta en gris (plan básico) y `crown` le pone corona (plan Life).
 */
export default function Mascot({
  pose = "idle",
  tone = "brand",
  crown = false,
  className = "",
  label,
}: {
  pose?: Pose;
  tone?: Tone;
  crown?: boolean;
  className?: string;
  label?: string;
}) {
  const arms = ARMS[pose];
  const neutral = tone === "neutral";
  const bodyFill = neutral ? "fill-muted" : "fill-brand-600";
  const bodyStroke = neutral ? "stroke-muted" : "stroke-brand-600";
  return (
    <svg
      viewBox="0 0 120 124"
      className={className}
      role={label ? "img" : undefined}
      aria-hidden={label ? undefined : true}
      fill="none"
    >
      {label && <title>{label}</title>}
      <g className="motion-safe:animate-[mascot-bob_7s_ease-in-out_infinite]">
        {/* Antena o corona */}
        {crown ? (
          <g>
            <path
              d="M44 26 40 9l13 8L60 4l7 13 13-8-4 17Z"
              className="fill-brand-500"
              strokeLinejoin="round"
            />
            <rect x="42" y="24" width="36" height="5" rx="2.5" className="fill-brand-600" />
            <circle cx="60" cy="4" r="2.6" className="fill-brand-300" />
          </g>
        ) : (
          <>
            <circle cx="60" cy="12" r="5" className="fill-brand-500" />
            <path d="M60 17v11" className="stroke-brand-500" strokeWidth="4" strokeLinecap="round" />
          </>
        )}

        {/* Cabeza */}
        <rect x="22" y="28" width="76" height="50" rx="20" className={bodyFill} />
        <rect x="34" y="40" width="52" height="26" rx="13" fill="rgb(255 255 255 / 0.16)" />
        <g className="mascot-eyes">
          <rect x="48" y="47" width="7" height="11" rx="3.5" fill="#fff" />
          <rect x="65" y="47" width="7" height="11" rx="3.5" fill="#fff" />
        </g>
        <rect x="55" y="63" width="10" height="3" rx="1.5" fill="rgb(255 255 255 / 0.7)" />

        {/* Cuerpo */}
        <rect x="32" y="82" width="56" height="26" rx="12" className={bodyFill} />
        <rect x="44" y="90" width="32" height="4" rx="2" fill="rgb(255 255 255 / 0.3)" />

        {/* Brazos. El derecho va agrupado con la mano para poder saludar al abrir el chat. */}
        <path d={arms.left} className={bodyStroke} strokeWidth="6" strokeLinecap="round" />
        {pose === "flag" && (
          <g>
            <path d="M12 62V6" className="stroke-brand-500" strokeWidth="3" strokeLinecap="round" />
            <path d="M12 8h28l-7 8 7 8H12Z" className="fill-brand-600" strokeLinejoin="round" />
            <circle cx="12" cy="62" r="5" className="fill-brand-500" />
          </g>
        )}
        <g className="mascot-arm">
          <path d={arms.right} className={bodyStroke} strokeWidth="6" strokeLinecap="round" />
          {arms.hand && <circle cx={arms.hand.cx} cy={arms.hand.cy} r="5" className="fill-brand-500" />}
          {pose === "build" && (
            <g transform="translate(109 44)">
              <g className="mascot-gear">
                <circle r="8" className="fill-brand-500 stroke-brand-500" strokeWidth="4" strokeDasharray="3.1 2.5" />
                <circle r="2.6" className="fill-card" />
              </g>
            </g>
          )}
        </g>

        {/* Pies */}
        <rect x="46" y="108" width="8" height="8" rx="4" className={bodyFill} />
        <rect x="66" y="108" width="8" height="8" rx="4" className={bodyFill} />

        {/* Detalles por pose */}
        {pose === "think" && (
          <g className="fill-brand-500">
            <circle cx="104" cy="40" r="2.5" />
            <circle cx="110" cy="40" r="2.5" opacity="0.7" />
            <circle cx="116" cy="40" r="2.5" opacity="0.4" />
          </g>
        )}
        {pose === "celebrate" && (
          <g className="stroke-brand-400" strokeWidth="3" strokeLinecap="round">
            <path d="M104 34v6" />
            <path d="M112 38l-4 4" />
            <path d="M16 34v6" />
            <path d="M8 38l4 4" />
          </g>
        )}
      </g>
    </svg>
  );
}
