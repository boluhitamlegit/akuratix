/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{js,ts,jsx,tsx}"],
  theme: {
    extend: {
      fontFamily: {
        sans: ['Inter', 'system-ui', '-apple-system', 'sans-serif'],
        pixel: ['Silkscreen', 'monospace'],
        mono: ['"JetBrains Mono"', 'ui-monospace', 'SFMono-Regular', 'monospace'],
      },
      colors: {
        akuratix: {
          yellow: '#FFC700',
          ink: '#111111',
          mint: '#8EC5A2',
          tan: '#E8BE8F',
          coral: '#EA9498',
        },
      },
      boxShadow: {
        brutal: '4px 4px 0px #111111',
        'brutal-sm': '2px 2px 0px #111111',
        'brutal-lg': '5px 5px 0px #111111',
      },
    },
  },
  plugins: [],
};