/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      fontFamily: {
        sans: ['Inter', 'system-ui', '-apple-system', 'BlinkMacSystemFont', '"Segoe UI"', 'sans-serif'],
        display: ['"Barlow Condensed"', 'Inter', 'system-ui', 'sans-serif'],
      },
      colors: {
        vfc: {
          black: '#080808',
          deep: '#101010',
          charcoal: '#181818',
          surface: '#202020',
          elevated: '#282828',
          hover: '#303030',
          border: '#353535',
          'border-soft': '#2A2A2A',
          'border-strong': '#4A4A4A',
          yellow: '#FFC400',
          'yellow-light': '#FFD43B',
          gold: '#F5B800',
          'gold-deep': '#C99400',
          muted: '#C7C7C7',
          grey: '#858585',
        },
      },
      boxShadow: {
        'vfc-glow': '0 0 24px rgba(255, 196, 0, 0.18)',
        'vfc-card': '0 8px 24px rgba(0, 0, 0, 0.35)',
        'vfc-modal': '0 24px 64px rgba(0, 0, 0, 0.6)',
      },
      backgroundImage: {
        'vfc-gold': 'linear-gradient(135deg, #FFD21F 0%, #FFC400 45%, #E6A800 100%)',
      },
      transitionTimingFunction: {
        vfc: 'cubic-bezier(0.22, 1, 0.36, 1)',
      },
      animation: {
        'fade-in': 'fadeIn 0.2s ease-in-out',
        'highlight': 'highlight 1.5s ease',
        'fade-in-up': 'fadeInUp 0.3s ease-out',
        'slide-in-right': 'slideInRight 0.3s ease-out',
        'slide-out-right': 'slideOutRight 0.2s ease-in',
        'shimmer': 'shimmer 1.5s infinite',
        'modal-in': 'modalIn 0.3s cubic-bezier(0.22, 1, 0.36, 1) both',
        'overlay-in': 'overlayIn 0.22s ease both',
      },
      keyframes: {
        fadeIn: {
          '0%': { opacity: 0, transform: 'scale(0.95)' },
          '100%': { opacity: 1, transform: 'scale(1)' },
        },
        fadeInUp: {
          '0%': { opacity: 0, transform: 'translateY(20px)' },
          '100%': { opacity: 1, transform: 'translateY(0)' },
        },
        slideInRight: {
          '0%': { opacity: 0, transform: 'translateX(100%)' },
          '100%': { opacity: 1, transform: 'translateX(0)' },
        },
        slideOutRight: {
          '0%': { opacity: 1, transform: 'translateX(0)' },
          '100%': { opacity: 0, transform: 'translateX(100%)' },
        },
        highlight: {
          '0%': { backgroundColor: 'rgba(255, 196, 0, 0.22)' },
          '100%': { backgroundColor: '#202020' },
        },
        shimmer: {
          '0%': { backgroundPosition: '200% 0' },
          '100%': { backgroundPosition: '-200% 0' },
        },
        modalIn: {
          '0%': { opacity: 0, transform: 'translateY(16px) scale(0.97)' },
          '100%': { opacity: 1, transform: 'translateY(0) scale(1)' },
        },
        overlayIn: {
          '0%': { opacity: 0 },
          '100%': { opacity: 1 },
        },
      },
    },
  },
  plugins: [],
};