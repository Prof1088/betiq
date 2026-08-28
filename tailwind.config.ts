import type { Config } from "tailwindcss";

const config: Config = {
  darkMode: "class",
  content: ["./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        ink: {
          950: "#04060C",
          900: "#070B14",
          850: "#0A0F1E",
          800: "#0D1526",
          700: "#121B30",
          600: "#1A2540",
        },
        surface: {
          DEFAULT: "#101A30",
          raised: "#16223C",
        },
        line: "#1E2A44",
        accent: {
          DEFAULT: "#00E676",
          bright: "#3DFF9C",
          soft: "rgba(0,230,118,0.12)",
          dim: "#00B35C",
        },
        gold: "#FFC24B",
        muted: "#8A97B4",
      },
      fontFamily: {
        sans: [
          "ui-sans-serif",
          "system-ui",
          "-apple-system",
          "Segoe UI",
          "Roboto",
          "Helvetica Neue",
          "Arial",
          "sans-serif",
        ],
        mono: [
          "ui-monospace",
          "SFMono-Regular",
          "Menlo",
          "Consolas",
          "monospace",
        ],
      },
      boxShadow: {
        card: "inset 0 1px 0 rgba(255,255,255,0.04), 0 8px 24px rgba(0,0,0,0.45)",
        glow: "0 0 24px rgba(0,230,118,0.25)",
      },
    },
  },
  plugins: [],
};

export default config;
