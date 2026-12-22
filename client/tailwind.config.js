/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  darkMode: 'class',
  theme: {
    extend: {
      colors: {
        cine: {
          bg: '#07070A',
          surface: '#0E1016',
          card: '#141720',
          crimson: '#E50914',
          'crimson-hover': '#C70812',
          gold: '#E8B84B',
          text: '#FFFFFF',
          muted: '#9CA3AF',
          success: '#29C77A',
          error: '#EF4444',
        },
      },
      fontFamily: {
        brand: ['"Cinzel"', 'Georgia', 'serif'],
        display: ['"Playfair Display"', 'Georgia', 'serif'],
        sans: ['"Plus Jakarta Sans"', 'Inter', 'system-ui', 'sans-serif'],
      },
      boxShadow: {
        'cine-glow': '0 10px 35px -10px rgba(229, 9, 20, 0.45)',
        'gold-glow': '0 10px 30px -10px rgba(232, 184, 75, 0.25)',
        'cine-card': '0 24px 60px -20px rgba(0, 0, 0, 0.85)',
      },
    },
  },
  plugins: [],
};
