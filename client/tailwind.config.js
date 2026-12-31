/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      fontFamily: {
        sans: ['Inter', 'ui-sans-serif', 'system-ui', '-apple-system', 'Segoe UI', 'Roboto', 'sans-serif'],
      },
      colors: {
        navy: {
          950: '#06101E',
          900: '#0A192F',
          800: '#112240',
          700: '#1B3358',
        },
        electric: {
          400: '#38BDF8',
          500: '#1D7AFC',
          600: '#0B63E5',
        },
      },
      boxShadow: {
        card: '0 1px 3px 0 rgb(10 25 47 / 0.05), 0 10px 28px -14px rgb(10 25 47 / 0.12)',
        pop: '0 16px 40px -12px rgb(10 25 47 / 0.24)',
        electric: '0 8px 22px -6px rgb(29 122 252 / 0.45)',
      },
      keyframes: {
        'fade-in': {
          from: { opacity: '0' },
          to: { opacity: '1' },
        },
        'rise-in': {
          from: { opacity: '0', transform: 'translateY(10px)' },
          to: { opacity: '1', transform: 'translateY(0)' },
        },
        'scale-in': {
          from: { opacity: '0', transform: 'scale(0.96)' },
          to: { opacity: '1', transform: 'scale(1)' },
        },
      },
      animation: {
        'fade-in': 'fade-in 0.2s ease-out both',
        'rise-in': 'rise-in 0.35s cubic-bezier(0.22, 1, 0.36, 1) both',
        'scale-in': 'scale-in 0.18s cubic-bezier(0.22, 1, 0.36, 1) both',
      },
    },
  },
  plugins: [],
};
