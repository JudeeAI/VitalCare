/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ["./app/**/*.{js,jsx,ts,tsx}", "./frontend/src/**/*.{js,jsx,ts,tsx}"],
  darkMode: "class",
  theme: {
    extend: {
      colors: {
        ink: {
          DEFAULT: "#0B1220",
          soft: "#141D2E",
          line: "#23304A",
        },
        paper: {
          DEFAULT: "#F6F7F5",
          dark: "#0B1220",
        },
        trace: {
          pulse: "#16A34A",
          bp: "#E11D48",
          spo2: "#0891B2",
          resp: "#D97706",
          temp: "#7C3AED",
        },
        severity: {
          normal: "#475569",
          warning: "#D97706",
          critical: "#DC2626",
        },
      },
      fontFamily: {
        sans: ["IBM Plex Sans", "ui-sans-serif", "system-ui", "sans-serif"],
        mono: ["IBM Plex Mono", "ui-monospace", "SFMono-Regular", "monospace"],
      },
      boxShadow: {
        card: "0 1px 2px 0 rgba(11,18,32,0.04), 0 1px 1px 0 rgba(11,18,32,0.03)",
      },
      borderRadius: {
        sm: "4px",
      },
    },
  },
  plugins: [],
};
