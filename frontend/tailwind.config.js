/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{js,jsx}"],
  darkMode: "class",
  theme: {
    extend: {
      colors: {
        // Sidebar / header — the "monitor bezel"
        ink: {
          DEFAULT: "#0B1220",
          soft: "#141D2E",
          line: "#23304A",
        },
        // Main canvas — clinical off-white, not stark hospital white
        paper: {
          DEFAULT: "#F6F7F5",
          dark: "#0B1220",
        },
        // Monitor-trace accent colors — each vital sign gets its own real-world channel color
        trace: {
          pulse: "#16A34A", // ECG green
          bp: "#E11D48", // BP rose
          spo2: "#0891B2", // SpO2 cyan
          resp: "#D97706", // Respiratory amber
          temp: "#7C3AED", // Temperature violet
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
