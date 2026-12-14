type Pose = "idle" | "wave" | "think" | "celebrate";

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
};

/**
 * Mascota de Nexus Life: un robot pequeño, dibujado en SVG y con un solo azul.
 * Es decorativa por defecto; pasa `label` cuando aporte información.
 */
export default function Mascot({
  pose = "idle",
  className = "",
  label,
}: {
  pose?: Pose;
  className?: string;
  label?: string;
}) {
  const arms = ARMS[pose];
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
        {/* Antena */}
        <circle cx="60" cy="12" r="5" className="fill-brand-500" />
        <path d="M60 17v11" className="stroke-brand-500" strokeWidth="4" strokeLinecap="round" />

        {/* Cabeza */}
        <rect x="22" y="28" width="76" height="50" rx="20" className="fill-brand-600" />
        <rect x="34" y="40" width="52" height="26" rx="13" fill="rgb(255 255 255 / 0.16)" />
        <g className="mascot-eyes">
          <rect x="48" y="47" width="7" height="11" rx="3.5" fill="#fff" />
          <rect x="65" y="47" width="7" height="11" rx="3.5" fill="#fff" />
        </g>
        <rect x="55" y="63" width="10" height="3" rx="1.5" fill="rgb(255 255 255 / 0.7)" />

        {/* Cuerpo */}
        <rect x="32" y="82" width="56" height="26" rx="12" className="fill-brand-600" />
        <rect x="44" y="90" width="32" height="4" rx="2" fill="rgb(255 255 255 / 0.3)" />

        {/* Brazos. El derecho va agrupado con la mano para poder saludar al abrir el chat. */}
        <path d={arms.left} className="stroke-brand-600" strokeWidth="6" strokeLinecap="round" />
        <g className="mascot-arm">
          <path d={arms.right} className="stroke-brand-600" strokeWidth="6" strokeLinecap="round" />
          {arms.hand && <circle cx={arms.hand.cx} cy={arms.hand.cy} r="5" className="fill-brand-500" />}
        </g>

        {/* Pies */}
        <rect x="46" y="108" width="8" height="8" rx="4" className="fill-brand-600" />
        <rect x="66" y="108" width="8" height="8" rx="4" className="fill-brand-600" />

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
