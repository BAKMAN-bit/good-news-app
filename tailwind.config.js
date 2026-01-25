/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [
    './src/**/*.{js,jsx}',
  ],
  theme: {
    extend: {
      colors: {
        // Warme, positive Farbpalette
        'good': {
          'light': '#F7F5F2',    // Hintergrund
          'dark': '#1A1A1A',     // Text
          'accent': '#2D5A27',   // Grün für Akzente
          'muted': '#6B6B6B',    // Sekundärtext
        }
      },
      fontFamily: {
        'serif': ['Georgia', 'Times New Roman', 'serif'],
        'sans': ['Inter', 'system-ui', 'sans-serif'],
      }
    },
  },
  plugins: [],
}
