/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{js,ts,jsx,tsx}"],
  theme: {
    extend: {
      colors: {
        gold: "var(--gold)",
        "gold-dim": "var(--gold-dim)",
        parchment: "var(--parchment)",
        obsidian: "var(--stone)",
        "stone-light": "var(--stone-light)",
        ember: "var(--ember)",
        tengri: {
          gold: "#e6be65",
          bronze: "#b88a44",
          darkgold: "#8c6721",
          dark: "#0a0d14",
          obsidian: "#070a0e",
          glow: "#38ef7d",
          rune: "#45e3c8",
        },
      },
      fontFamily: {
        display: ["Cinzel", "MedievalSharp", "serif"],
        cinzel: ["Cinzel", "serif"],
        cinzelDeco: ['"Cinzel Decorative"', "Cinzel", "serif"],
        marcellus: ["Marcellus", "Cinzel", "serif"],
        sans: ['"Plus Jakarta Sans"', "system-ui", "sans-serif"],
      },
      boxShadow: {
        "gold-glow": "0 0 25px -3px rgba(230, 190, 101, 0.35)",
        "rune-glow": "0 0 20px -2px rgba(69, 227, 200, 0.4)",
        "inner-carved": "inset 0 2px 6px rgba(0, 0, 0, 0.8), inset 0 0 12px rgba(184, 138, 68, 0.15)",
      },
    },
  },
  plugins: [],
};
