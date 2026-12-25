/** @type {import('tailwindcss').Config} */
export default {
  darkMode: 'class',
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        primary: '#FF6464',
        secondary: '#00A8CC',
        dark: '#21243D',
        light: '#8695A4',
        tint: '#EDF7FA',
        badge: '#142850',
        divider: '#E0E0E0',
        night: '#0F1221',
        surface: '#171B30',
        surfaceAlt: '#1D223B',
      },
      fontFamily: {
        heebo: ['Heebo', 'sans-serif'],
      },
      boxShadow: {
        card: '0px 4px 14px 0px rgba(187, 225, 250, 0.28)',
        soft: '0px 14px 36px -12px rgba(33, 36, 61, 0.16)',
        glow: '0px 10px 28px -8px rgba(255, 100, 100, 0.45)',
      },
    },
  },
  plugins: [],
};
