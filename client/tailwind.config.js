/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        forest: '#1b4332',
        pine: '#2d6a4f',
        sage: '#52b788',
        mint: '#d8f3dc',
        sprout: '#b7e4c7',
        cream: '#f8f4ec',
        sand: '#efe8da',
        harvest: '#f4a261',
      },
      fontFamily: {
        display: ['"Playfair Display"', 'Georgia', 'serif'],
        sans: ['"DM Sans"', 'system-ui', 'sans-serif'],
      },
      boxShadow: {
        soft: '0 4px 20px rgba(27, 67, 50, 0.08)',
        card: '0 10px 30px rgba(27, 67, 50, 0.10)',
      },
    },
  },
  plugins: [],
};
