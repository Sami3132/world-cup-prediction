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
        bg: "var(--color-bg)",
        surface: "var(--color-surface)",
        s2: "var(--color-surface-2)",
        s3: "var(--color-surface-3)",

        accent: {
          DEFAULT: "var(--color-accent)",
          strong: "var(--color-accent-strong)",
          dim: "var(--color-accent-dim)",
        },
        gold: {
          DEFAULT: "var(--color-gold)",
          strong: "var(--color-gold-strong)",
          dim: "var(--color-gold-dim)",
        },
        silver: {
          DEFAULT: "var(--color-silver)",
          dim: "var(--color-silver-dim)",
        },
        bronze: {
          DEFAULT: "var(--color-bronze)",
          dim: "var(--color-bronze-dim)",
        },

        danger: {
          DEFAULT: "var(--color-danger)",
          dim: "var(--color-danger-dim)",
        },
        warning: {
          DEFAULT: "var(--color-warning)",
          dim: "var(--color-warning-dim)",
        },
        live: "var(--color-live)",

        text: "var(--color-text)",
        t2: "var(--color-text-2)",
        t3: "var(--color-text-3)",

        border: "var(--color-border)",
        "border-s": "var(--color-border-strong)",

        "pts-high": "var(--color-pts-high)",
        "pts-mid": "var(--color-pts-mid)",
        "pts-zero": "var(--color-pts-zero)",
      },
      fontFamily: {
        sans: ["var(--font-barlow)", "system-ui", "sans-serif"],
        condensed: ["var(--font-condensed)", "sans-serif"],
      },
      boxShadow: {
        "glow-green": "var(--glow-green)",
        "glow-gold": "var(--glow-gold)",
        soft: "var(--glow-soft)",
      },
      borderRadius: {
        "2xl": "1rem",
        "3xl": "1.5rem",
      },
      maxWidth: {
        content: "var(--max-content)",
      },
      scale: {
        "98": "0.98",
        "97": "0.97",
      },
      transitionTimingFunction: {
        "out-expo": "cubic-bezier(0.16, 1, 0.3, 1)",
      },
      keyframes: {
        "rise": {
          from: { opacity: "0", transform: "translateY(8px)" },
          to: { opacity: "1", transform: "translateY(0)" },
        },
      },
      animation: {
        rise: "rise 0.4s cubic-bezier(0.16, 1, 0.3, 1) both",
      },
    },
  },
  plugins: [],
};
export default config;
