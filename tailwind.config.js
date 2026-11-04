/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [
    "./frontend/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        navy: {
          900: "#0A192F",
          800: "#0F2444",
          700: "#16335C",
          600: "#1E4273",
        },
        royal: {
          900: "#1E3A8A",
          800: "#1D4ED8",
          700: "#2563EB",
          600: "#3B82F6",
          500: "#60A5FA",
        },
        lime: {
          DEFAULT: "#84CC16",
          dark: "#65A30D",
          light: "#A3E635",
          hover: "#4D7C0F",
        },
        lightBlue: {
          50: "#F0F7FF",
          100: "#E0EFFF",
          200: "#BAE0FF",
        }
      },
    },
  },
  plugins: [],
};
