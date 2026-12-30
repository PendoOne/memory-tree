import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./app/**/*.{js,ts,jsx,tsx,mdx}",
    "./components/**/*.{js,ts,jsx,tsx,mdx}",
    "./lib/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        forest: "#10291F",
        ink: "#07130F",
        gold: "#D6AE61",
        "gold-bright": "#F2D28E",
        "gold-deep": "#9B7335",
        wine: "#8A493D",
        cream: "#E8DCC0",
        "cream-dim": "#C9BD9F",
      },
      fontFamily: {
        display: ["Cormorant Garamond", "Georgia", "serif"],
        body: ["Manrope", "Helvetica Neue", "Arial", "sans-serif"],
        script: ["Italianno", "Cormorant Garamond", "cursive"],
      },
      boxShadow: {
        "gold-glow": "0 0 40px rgba(214, 174, 97, 0.28)",
        "card-deep": "0 40px 120px rgba(0, 0, 0, 0.65)",
      },
    },
  },
  plugins: [],
};

export default config;