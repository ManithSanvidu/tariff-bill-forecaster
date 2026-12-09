/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [
    "./src/pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/components/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      fontFamily: {
        sans: ["'Plus Jakarta Sans'", "Inter", "Segoe UI", "system-ui", "-apple-system", "sans-serif"],
        mono: ["'JetBrains Mono'", "'Cascadia Mono'", "Consolas", "ui-monospace", "monospace"],
      },
      colors: {
        grid: {
          paper: "#F6F5F0",
          surface: "#FFFFFF",
          ink: "#0F2922",
          forest: "#163D33",
          muted: "#5C6660",
          border: "#E4E2DA",
          emerald: "#0D9488",
          amber: "#D97706",
          terracotta: "#C2410C",
        },
        mac: {
          bg: "#F6F5F0",
          card: "#FFFFFF",
          subtle: "#EFECE4",
          border: "#E4E2DA",
          blue: "#0F2922",
          blueHover: "#163D33",
          red: "#C2410C",
          yellow: "#D97706",
          green: "#0D9488",
          dark: "#0F2922",
          muted: "#5C6660",
        },
      },
      boxShadow: {
        "mac-window":
          "0 12px 32px -12px rgba(15, 41, 34, 0.10), 0 1px 3px rgba(15, 41, 34, 0.05)",
        "mac-elevated":
          "0 10px 24px -6px rgba(15, 41, 34, 0.14), 0 4px 10px -4px rgba(15, 41, 34, 0.06)",
      },
    },
  },
  plugins: [],
};
