/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        obsidian: "#07070A",
        ink: "#0D0D12",
        ivory: "#F6F1E8",
        gold: {
          1: "#F5E2B8",
          2: "#E6C98A",
          3: "#C6A15B",
        },
        emerald: "#10B981",
      },
      fontFamily: {
        sans: ["Inter", "system-ui", "sans-serif"],
        serif: ['"Cormorant Garamond"', "Georgia", "serif"],
        display: ["Cinzel", "Georgia", "serif"],
      },
      boxShadow: {
        gold: "0 0 0 1px rgba(198,161,91,0.45), 0 24px 60px rgba(0,0,0,0.35)",
      },
    },
  },
  plugins: [],
};
