/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        forest: { DEFAULT: '#142C2B', 2: '#263B35' },
        gold: { DEFAULT: '#D5AF62', light: '#E9D8AC' },
        cream: '#F6F4EE',
        ink: '#263B35',
        muted: '#7D8982',
        pos: '#168568',
        neg: '#C75B52',
        warn: '#E5A63B',
        line: '#E6E2D6',
      },
      fontFamily: {
        head: ['"Plus Jakarta Sans"', 'Manrope', 'system-ui', 'sans-serif'],
        body: ['Inter', 'system-ui', 'sans-serif'],
      },
      borderRadius: { xl2: '1.25rem' },
      boxShadow: { soft: '0 1px 2px rgba(20,44,43,.04), 0 8px 24px -12px rgba(20,44,43,.12)' },
    },
  },
  plugins: [],
};
