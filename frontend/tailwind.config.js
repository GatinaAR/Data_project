/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ["./src/**/*.{js,ts,jsx,tsx,mdx}"],
  theme: {
    extend: {
      colors: {
        pulse: {
          canvas: "#f8f9ff",
          surface: "#ffffff",
          low: "#eff4ff",
          container: "#e6eeff",
          high: "#dde9ff",
          outline: "#c3c6d7",
          ink: "#0d1c2f",
          muted: "#434655",
          primary: "#004ac6",
          primaryBright: "#2563eb",
          teal: "#006243",
          emerald: "#059669",
          amber: "#d97706",
          rose: "#e11d48",
          violet: "#7c3aed",
        },
      },
      fontFamily: {
        display: ["var(--font-jakarta)", "Arial", "sans-serif"],
        sans: ["var(--font-inter)", "Arial", "sans-serif"],
        mono: ["var(--font-mono)", "monospace"],
      },
      boxShadow: {
        surgical: "0 4px 12px -2px rgba(15, 23, 42, 0.08), 0 2px 4px -1px rgba(15, 23, 42, 0.04)",
      },
    },
  },
  plugins: [],
}

