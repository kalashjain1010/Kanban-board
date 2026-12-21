import defaultTheme from "tailwindcss/defaultTheme";

const token = (name) => `rgb(var(--${name}) / <alpha-value>)`;

/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{js,ts,jsx,tsx}"],
  darkMode: "class",
  theme: {
    extend: {
      fontFamily: {
        sans: ["Inter Variable", ...defaultTheme.fontFamily.sans],
      },
      colors: {
        canvas: token("canvas"),
        column: token("column"),
        surface: {
          DEFAULT: token("surface"),
          hover: token("surface-hover"),
        },
        line: {
          DEFAULT: token("line"),
          strong: token("line-strong"),
        },
        fg: token("fg"),
        muted: token("muted"),
        subtle: token("subtle"),
        accent: {
          DEFAULT: token("accent"),
          fg: token("accent-fg"),
          soft: token("accent-soft"),
        },
        danger: token("danger"),
      },
      boxShadow: {
        card: "0 1px 2px rgb(0 0 0 / 0.05), 0 0 0 1px rgb(var(--line) / 1)",
        "card-hover":
          "0 4px 12px -2px rgb(0 0 0 / 0.08), 0 0 0 1px rgb(var(--line-strong) / 1)",
        lifted:
          "0 18px 40px -12px rgb(0 0 0 / 0.35), 0 0 0 1px rgb(var(--accent) / 0.6)",
        popover:
          "0 12px 32px -8px rgb(0 0 0 / 0.25), 0 0 0 1px rgb(var(--line) / 1)",
      },
      keyframes: {
        "fade-in": { from: { opacity: "0" }, to: { opacity: "1" } },
        "pop-in": {
          from: { opacity: "0", transform: "translateY(4px) scale(0.98)" },
          to: { opacity: "1", transform: "translateY(0) scale(1)" },
        },
        "slide-up": {
          from: { opacity: "0", transform: "translate(-50%, 12px)" },
          to: { opacity: "1", transform: "translate(-50%, 0)" },
        },
      },
      animation: {
        "fade-in": "fade-in 150ms ease-out",
        "pop-in": "pop-in 160ms cubic-bezier(0.2, 0.9, 0.3, 1)",
        "slide-up": "slide-up 200ms cubic-bezier(0.2, 0.9, 0.3, 1)",
      },
    },
  },
  plugins: [],
};
