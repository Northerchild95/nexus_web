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
        display: ["clamp(2.75rem, 7vw, 4.5rem)", { lineHeight: "1.02", letterSpacing: "-0.04em" }],
        heading: ["clamp(1.75rem, 3vw, 2.5rem)", { lineHeight: "1.15", letterSpacing: "-0.02em" }],
        body: ["1.0625rem", { lineHeight: "1.65" }],
        label: ["0.875rem", { lineHeight: "1.4" }],
      },
      boxShadow: { card: "var(--shadow-card)", lift: "var(--shadow-lift)" },
      borderRadius: { "4xl": "32px", panel: "24px", control: "14px" },
      fontFamily: { sans: ["var(--font-jakarta)", "system-ui", "sans-serif"] },
    },
  },
  plugins: [],
};
export default config;
