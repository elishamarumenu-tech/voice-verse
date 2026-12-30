/** @type {import('tailwindcss').Config} */
export default {
  darkMode: 'class',
  content: [
    './index.html',
    './src/**/*.{js,jsx}'
  ],
  theme: {
    extend: {
      fontFamily: {
        sans: ['Inter', 'Noto Sans Telugu', 'system-ui', 'sans-serif'],
        serif: ['Lora', 'Georgia', 'Noto Serif Telugu', 'serif'],
        telugu: ['Noto Sans Telugu', 'sans-serif']
      }
    }
  },
  plugins: []
};
