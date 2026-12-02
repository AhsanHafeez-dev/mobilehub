import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./src/pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/components/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        navy: {
          DEFAULT: "#0A192F",
          950: "#061225",
          900: "#0A192F",
          800: "#0B1B36",
          700: "#112240",
          600: "#17325C",
        },
        accent: {
          DEFAULT: "#FF6B00",
          600: "#F26522",
          700: "#D95412",
        },
        muted: "#B0B0B0",
        hairline: "rgba(255, 255, 255, 0.15)",
      },
      fontFamily: {
        sans: ["var(--font-inter)", "system-ui", "sans-serif"],
        display: ["var(--font-montserrat)", "system-ui", "sans-serif"],
        marker: ["var(--font-marker)", "cursive"],
      },
      boxShadow: {
        glow: "0 0 0 1px rgba(255,107,0,0.35), 0 18px 45px -20px rgba(255,107,0,0.35)",
        card: "0 20px 45px -30px rgba(0,0,0,0.9)",
      },
      keyframes: {
        "slide-in": {
          from: { transform: "translateX(100%)" },
          to: { transform: "translateX(0)" },
        },
        "fade-in": {
          from: { opacity: "0" },
          to: { opacity: "1" },
        },
        "modal-in": {
          from: { opacity: "0", transform: "translateY(12px) scale(0.98)" },
          to: { opacity: "1", transform: "translateY(0) scale(1)" },
        },
      },
      animation: {
        "slide-in": "slide-in 260ms cubic-bezier(0.22,1,0.36,1)",
        "fade-in": "fade-in 180ms ease-out",
        "modal-in": "modal-in 220ms cubic-bezier(0.22,1,0.36,1)",
      },
    },
  },
  plugins: [],
};

export default config;
