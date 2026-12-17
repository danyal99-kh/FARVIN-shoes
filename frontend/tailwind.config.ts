import type { Config } from "tailwindcss";

const config: Config = {
  darkMode: "class",
  content: [
    "./pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./components/**/*.{js,ts,jsx,tsx,mdx}",
    "./app/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/**/*.{js,ts,jsx,tsx,mdx}"
  ],
  theme: {
    extend: {
      colors: {
        brand: {
          gold: "#D6A45F",
          charcoal: "#292B27",
          smoke: "#171A20",
          burgundy: "#8D3548",
          "warm-white": "#F5F3EF",
          white: "#FFFFFF",
        },
      },
      fontFamily: {
        vazir: ["var(--font-vazir)", "sans-serif"],
      },
    },
  },
  plugins: [],
};

export default config;