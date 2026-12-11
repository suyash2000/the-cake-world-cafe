import type { Config } from "tailwindcss";

const config: Config = {
  darkMode: "class",
  content: [
    "./src/pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/components/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        coffee: {
          50: "#FAF5F2",
          100: "#F2E6DF",
          200: "#E4CCBE",
          300: "#D0A893",
          400: "#B87E62",
          500: "#8C5843",
          600: "#6B4133",
          700: "#4B2E2B",
          800: "#3A2220",
          900: "#261614",
          950: "#170C0B",
        },
        cream: {
          DEFAULT: "#FFF8F0",
          50: "#FFFDFB",
          100: "#FFF8F0",
          200: "#F7EBDD",
          300: "#EDDAC4",
        },
        caramel: {
          DEFAULT: "#C89B6D",
          50: "#FBF7F2",
          100: "#F5EBDD",
          200: "#E9D2B5",
          300: "#DBB88E",
          400: "#C89B6D",
          500: "#B37E49",
          600: "#926236",
          700: "#734B2A",
        },
        sage: {
          DEFAULT: "#7A9A7E",
          50: "#F3F7F4",
          100: "#E2ECE3",
          200: "#C5D9C7",
          300: "#9EBFA2",
          400: "#7A9A7E",
          500: "#5B7A5F",
          600: "#47614B",
          700: "#394E3C",
        },
      },
      fontFamily: {
        serif: ["var(--font-playfair)", "Georgia", "serif"],
        sans: ["var(--font-jakarta)", "system-ui", "sans-serif"],
      },
      boxShadow: {
        soft: "0 10px 30px -10px rgba(75, 46, 43, 0.12)",
        glass: "0 8px 32px rgba(75, 46, 43, 0.08)",
        card: "0 4px 20px -2px rgba(75, 46, 43, 0.08)",
      },
      animation: {
        "float-slow": "float 6s ease-in-out infinite",
        shimmer: "shimmer 2s linear infinite",
      },
      keyframes: {
        float: {
          "0%, 100%": { transform: "translateY(0px)" },
          "50%": { transform: "translateY(-8px)" },
        },
        shimmer: {
          "0%": { backgroundPosition: "-200% 0" },
          "100%": { backgroundPosition: "200% 0" },
        },
      },
    },
  },
  plugins: [],
};

export default config;
