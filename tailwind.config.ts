import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./src/app/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/components/**/*.{js,ts,jsx,tsx,mdx}"
  ],
  theme: {
    extend: {
      colors: {
        femergy: {
          bg: "#f8fafc",
          panel: "#ffffff",
          card: "#f1f5f9",
          green: "#148c5c",
          teal: "#0f9488",
          blue: "#2563eb",
          yellow: "#d97706",
          pink: "#be185d",
          danger: "#dc2626"
        }
      },
      boxShadow: {
        neon: "0 10px 30px rgba(20, 140, 92, 0.10)",
        teal: "0 10px 26px rgba(15, 148, 136, 0.10)"
      }
    }
  },
  plugins: []
};

export default config;
