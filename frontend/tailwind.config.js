/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        navy: {
          50: '#f0f4f8',
          100: '#d9e2ec',
          200: '#bcccdc',
          600: '#243b53',
          700: '#1a365d',
          800: '#102a43',
          900: '#0b1e33',
        },
      },
    },
  },
  plugins: [],
};
