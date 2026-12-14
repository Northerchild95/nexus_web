import type { Config } from "tailwindcss";

// Los colores leen variables CSS (src/app/globals.css) → un solo nombre sirve para claro y oscuro.
const v = (name: string) => `rgb(var(--${name}) / <alpha-value>)`;

const config: Config = {
  darkMode: "class",
  content: ["./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        brand: {
          50: v("brand-50"), 100: v("brand-100"), 200: v("brand-200"), 300: v("brand-300"),
          400: v("brand-400"), 500: v("brand-500"), 600: v("brand-600"), 700: v("brand-700"), 800: v("brand-800"),
        },
        accent: { aqua: v("accent-aqua"), mint: v("accent-mint"), amber: v("accent-amber"), rose: v("accent-rose") },
        surface: v("surface"),
        surfaceSoft: v("surface-soft"),
        surfaceStrong: v("surface-strong"),
        card: v("card"),
        frame: v("frame"),
        ink: v("ink"),
        muted: v("muted"),
        border: v("border"),
        success: v("success"),
        danger: v("danger"),
        warning: v("warning"),
      },
      fontSize: {
        display: ["clamp(2.75rem, 6vw, 4.5rem)", { lineHeight: "1.02", letterSpacing: "-0.045em" }],
        heading: ["clamp(2rem, 3.4vw, 2.5rem)", { lineHeight: "1.12", letterSpacing: "-0.025em" }],
        title: ["1.5rem", { lineHeight: "1.3", letterSpacing: "-0.015em" }],
        subtitle: ["1.25rem", { lineHeight: "1.5", letterSpacing: "-0.01em" }],
        body: ["1.0625rem", { lineHeight: "1.65" }],
        label: ["0.875rem", { lineHeight: "1.4" }],
        eyebrow: ["0.75rem", { lineHeight: "1.1", letterSpacing: "0.14em" }],
      },
      maxWidth: { shell: "75rem" },
      boxShadow: { card: "var(--shadow-card)", lift: "var(--shadow-lift)" },
      borderRadius: { "4xl": "32px", panel: "24px", card: "16px", control: "12px" },
      fontFamily: { sans: ["var(--font-jakarta)", "system-ui", "sans-serif"] },
    },
  },
  plugins: [],
};
export default config;
