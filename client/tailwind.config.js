/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        canvas: '#F8FBF9',
        mint: {
          50: '#ECFDF5',
          100: '#D1FAE5',
          200: '#A7F3D0',
          500: '#10B981',
          600: '#059669'
        },
        forest: {
          700: '#15803D',
          800: '#166534',
          900: '#14532D',
          950: '#064E3B'
        }
      },
      fontFamily: {
        sans: ['"Plus Jakarta Sans"', '"Hind Siliguri"', 'system-ui', 'sans-serif'],
        bengali: ['"Hind Siliguri"', '"Plus Jakarta Sans"', 'sans-serif']
      },
      boxShadow: {
        card: '0 4px 20px -4px rgba(20, 83, 45, 0.06), 0 1px 3px rgba(15, 23, 42, 0.04)',
        elevated: '0 12px 32px -8px rgba(20, 83, 45, 0.12)'
      }
    }
  },
  plugins: []
};
