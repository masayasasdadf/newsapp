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
        primary: {
          50: "#f0f4ff",
          100: "#e0eaff",
          200: "#c7d7fe",
          300: "#a5bbfd",
          400: "#8098fb",
          500: "#6172f3",
          600: "#444fe8",
          700: "#3538cd",
          800: "#2d31a6",
          900: "#2d3282",
        },
        accent: {
          50: "#fff8ed",
          100: "#ffefd3",
          200: "#ffdca6",
          300: "#ffc36d",
          400: "#ffa032",
          500: "#ff830a",
          600: "#f06500",
          700: "#c74d04",
          800: "#9e3c0b",
          900: "#7f330d",
        },
      },
      fontFamily: {
        sans: [
          "Hiragino Kaku Gothic ProN",
          "Hiragino Sans",
          "Noto Sans JP",
          "sans-serif",
        ],
      },
    },
  },
  plugins: [],
};
export default config;
