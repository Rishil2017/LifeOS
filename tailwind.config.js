/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  darkMode: 'class',
  theme: {
    extend: {
      colors: {
        ink: {
          950: '#0a0a0f',
          900: '#0e0e15',
          850: '#12121b',
          800: '#161620',
          700: '#1d1d29',
          600: '#252533',
          500: '#33334a',
          400: '#52526b',
          300: '#8b8ba6',
          200: '#c7c7d9',
          100: '#e8e8f0',
        },
        // Accent palette is driven by CSS variables so the theme picker can
        // swap the entire scheme without a rebuild.
        accent: {
          100: 'rgb(var(--accent-100) / <alpha-value>)',
          200: 'rgb(var(--accent-200) / <alpha-value>)',
          300: 'rgb(var(--accent-300) / <alpha-value>)',
          400: 'rgb(var(--accent-400) / <alpha-value>)',
          500: 'rgb(var(--accent-500) / <alpha-value>)',
          600: 'rgb(var(--accent-600) / <alpha-value>)',
          700: 'rgb(var(--accent-700) / <alpha-value>)',
          800: 'rgb(var(--accent-800) / <alpha-value>)',
          900: 'rgb(var(--accent-900) / <alpha-value>)',
          DEFAULT: 'rgb(var(--accent-500) / <alpha-value>)',
        },
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', '-apple-system', 'sans-serif'],
        serif: ['"Instrument Serif"', 'ui-serif', 'serif'],
      },
      boxShadow: {
        glow: '0 0 40px -10px rgb(var(--accent-600) / 0.45)',
        soft: '0 2px 12px -4px rgba(0,0,0,0.4)',
        panel: '0 20px 60px -20px rgba(0,0,0,0.6)',
      },
      backdropBlur: {
        xs: '2px',
      },
      animation: {
        'fade-in': 'fadeIn .25s ease-out',
        'scale-in': 'scaleIn .2s cubic-bezier(.16,1,.3,1)',
        'slide-up': 'slideUp .35s cubic-bezier(.16,1,.3,1)',
        shimmer: 'shimmer 2s linear infinite',
        breathe: 'breathe 6s ease-in-out infinite',
      },
      keyframes: {
        fadeIn: { '0%': { opacity: 0 }, '100%': { opacity: 1 } },
        scaleIn: { '0%': { opacity: 0, transform: 'scale(.96)' }, '100%': { opacity: 1, transform: 'scale(1)' } },
        slideUp: { '0%': { opacity: 0, transform: 'translateY(12px)' }, '100%': { opacity: 1, transform: 'translateY(0)' } },
        shimmer: { '0%': { backgroundPosition: '-200% 0' }, '100%': { backgroundPosition: '200% 0' } },
        breathe: {
          '0%, 100%': { transform: 'scale(1)', opacity: 0.65 },
          '50%': { transform: 'scale(1.06)', opacity: 1 },
        },
      },
    },
  },
  plugins: [],
};
