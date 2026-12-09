/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  darkMode: 'class',
  theme: {
    extend: {
      fontFamily: {
        sans: ['Inter', 'system-ui', 'sans-serif'],
        mono: ['JetBrains Mono', 'monospace'],
      },
      colors: {
        navy: {
          950: '#060B14',
          900: '#0B1221',
          850: '#0F172A',
          800: '#131F36',
          700: '#1E293B',
        },
      },
    },
  },
  plugins: [],
};
