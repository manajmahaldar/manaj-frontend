/** @type {import('tailwindcss').Config} */
const TEAL = {
  50: "#F1F7F7", 100: "#E8F2F1", 200: "#C9E0DE", 300: "#9CC6C3", 400: "#5FA19D",
  500: "#2C817D", 600: "#0E6B68", 700: "#0A5A58", 800: "#0A4846", 900: "#0B3B3A", 950: "#062322",
};
const NEUTRAL = {
  50: "#F6F7F7", 100: "#EFF1F1", 200: "#E3E7E6", 300: "#CED4D3", 400: "#A3ACAB",
  500: "#76817F", 600: "#5C6866", 700: "#4B5856", 800: "#2E3A39", 900: "#152120", 950: "#0B1313",
};

export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      // ─── COLOR TOKENS ───────────────────────────────────────────────────
      // One calm brand colour (deep water teal), cool neutral greys, and a
      // few status colours. WhatsApp green is used only on WhatsApp buttons.
      colors: {
        primary: {
          DEFAULT: "#0E6B68",
          dark:    "#0A5250",
          light:   "#3A8D8A",
          muted:   "#E8F2F1",
        },
        // Same family as primary; older pages use these names
        secondary: {
          DEFAULT: "#0E6B68",
          dark:    "#0E6B68",
          light:   "#3A8D8A",
          muted:   "#E8F2F1",
        },
        accent: {
          DEFAULT: "#A1620C",
          muted:   "#FBF3E4",
        },
        success: { DEFAULT: "#1E7A46", muted: "#E7F4EC" },
        warning: { DEFAULT: "#A1620C", muted: "#FBF3E4" },
        error:   { DEFAULT: "#C0392B", muted: "#FCEDEB" },
        info:    { DEFAULT: "#0E6B68", muted: "#E8F2F1" },
        whatsapp: { DEFAULT: "#1E9E50", dark: "#178543" },
        ocean:   { DEFAULT: "#0B3C49", deep: "#072A33", light: "#13606E" },
        surface: {
          0: "#FFFFFF",
          1: "#F1F6F6",
          2: "#E3ECEC",
          3: "#CED4D3",
        },
        "text-primary":   "#152120",
        "text-secondary": "#4B5856",
        "text-tertiary":  "#76817F",
        "text-disabled":  "#B5BDBC",
        "text-inverse":   "#FFFFFF",
        border: {
          DEFAULT: "#E3E7E6",
          strong:  "#CED4D3",
          subtle:  "#F1F3F3",
        },
        // Ad-hoc Tailwind blues/indigos across older pages follow the brand,
        // and greys follow the neutral scale, so nothing looks off-brand.
        blue: TEAL, indigo: TEAL, sky: TEAL, cyan: TEAL, teal: TEAL,
        purple: TEAL, violet: TEAL,
        gray: NEUTRAL, slate: NEUTRAL,
      },

      // ─── FONT FAMILY ────────────────────────────────────────────────────
      // Anek: one family drawn for Latin, Bengali, Devanagari and Odia together.
      fontFamily: {
        sans: ["Anek Rupee", "Anek Latin", "Anek Bangla", "Anek Devanagari", "Anek Odia", "system-ui", "-apple-system", "Segoe UI", "sans-serif"],
      },

      // ─── FONT SIZE SCALE ────────────────────────────────────────────────
      fontSize: {
        "2xs": ["0.625rem", { lineHeight: "1rem" }],       // 10px
        "xs":  ["0.8125rem", { lineHeight: "1.125rem" }],  // 13px
        "sm":  ["0.875rem", { lineHeight: "1.25rem" }],    // 14px
        "base":["1rem",     { lineHeight: "1.5rem" }],     // 16px
        "lg":  ["1.125rem", { lineHeight: "1.75rem" }],    // 18px
        "xl":  ["1.25rem",  { lineHeight: "1.875rem" }],   // 20px
        "2xl": ["1.5rem",   { lineHeight: "2rem" }],       // 24px
        "3xl": ["1.875rem", { lineHeight: "2.375rem" }],   // 30px
        "4xl": ["2.25rem",  { lineHeight: "2.75rem" }],    // 36px
        "5xl": ["3rem",     { lineHeight: "1.15" }],       // 48px
        "6xl": ["3.75rem",  { lineHeight: "1.1" }],        // 60px
      },

      // ─── BORDER RADIUS SCALE (4 values only) ────────────────────────────
      borderRadius: {
        "none": "0px",
        "sm":   "6px",    // small elements
        "md":   "8px",    // inputs, small badges — replaces rounded-lg
        "lg":   "12px",   // buttons, tags — replaces rounded-xl
        "xl":   "16px",   // cards — replaces rounded-2xl
        "2xl":  "20px",   // large sheets
        "full": "9999px", // pills
      },

      // ─── BOX SHADOW SCALE ────────────────────────────────────────────────
      // One subtle elevation for cards; a softer lift for menus and sheets.
      boxShadow: {
        "xs": "0 1px 2px rgba(16, 33, 32, 0.05)",
        "sm": "0 1px 2px rgba(16, 33, 32, 0.06)",
        "md": "0 1px 3px rgba(16, 33, 32, 0.08)",
        "lg": "0 8px 24px rgba(16, 33, 32, 0.12)",
        "xl": "0 12px 32px rgba(16, 33, 32, 0.14)",
        "2xl": "0 12px 32px rgba(16, 33, 32, 0.14)",
        "primary-sm": "none", "primary-md": "none", "secondary-sm": "none", "accent-sm": "none", "error-sm": "none",
        "none": "none",
      },

      // ─── TRANSITION ──────────────────────────────────────────────────────
      transitionDuration: {
        "150": "150ms",
        "200": "200ms",
        "300": "300ms",
      },
      transitionTimingFunction: {
        "smooth": "cubic-bezier(0.4, 0, 0.2, 1)",
      },

      // ─── ANIMATIONS ──────────────────────────────────────────────────────
      keyframes: {
        shimmer: {
          "0%":   { backgroundPosition: "200% 0" },
          "100%": { backgroundPosition: "-200% 0" },
        },
        "gentle-pulse": {
          "0%, 100%": { opacity: "0.4" },
          "50%":      { opacity: "0.75" },
        },
        "fade-in": {
          from: { opacity: "0", transform: "translateY(8px)" },
          to:   { opacity: "1", transform: "translateY(0)" },
        },
        "scale-in": {
          from: { opacity: "0", transform: "scale(0.96)" },
          to:   { opacity: "1", transform: "scale(1)" },
        },
      },
      animation: {
        "shimmer":       "shimmer 1.5s infinite linear",
        "gentle-pulse":  "gentle-pulse 4s ease-in-out infinite",
        "fade-in":       "fade-in 0.3s ease-out",
        "scale-in":      "scale-in 0.2s ease-out",
      },
    },
  },
  plugins: [],
};
