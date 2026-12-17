/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [
    './src/pages/**/*.{js,ts,jsx,tsx,mdx}',
    './src/components/**/*.{js,ts,jsx,tsx,mdx}',
    './src/app/**/*.{js,ts,jsx,tsx,mdx}',
    './src/jewelrystudio/**/*.{js,ts,jsx,tsx,mdx}',
  ],
  theme: {
    extend: {
      colors: {
        background: '#fbfbfe',
        darkbg: '#0a0c10',
        brand: {
          blue: '#2563eb',
          'blue-hover': '#1d4ed8',
          'blue-light': '#eff6ff',
          indigo: '#4f46e5',
          'indigo-light': '#eef2ff',
          orange: '#2563eb',
          'orange-hover': '#1d4ed8',
          'orange-light': '#eff6ff',
          purple: '#4f46e5',
          'purple-light': '#eef2ff',
          dark: '#0a0f1d',
          slate: '#0f172a',
        },
        surface: {
          50: '#f8fafc',
          100: '#f1f5f9',
          200: '#e2e8f0',
          300: '#cbd5e1',
          400: '#94a3b8',
          800: '#111827',
          900: '#0a0f1d',
        },
      },
      fontFamily: {
        sans: ['var(--font-inter)', 'system-ui', 'sans-serif'],
        display: ['var(--font-outfit)', 'system-ui', 'sans-serif'],
        mono: ['var(--font-jetbrains-mono)', 'monospace'],
      },
      animation: {
        'pulse-glow': 'pulseGlow 4s ease-in-out infinite',
        'float-slow': 'float 6s ease-in-out infinite',
        'float-medium': 'float 4s ease-in-out infinite reverse',
        'spin-slow': 'spin 18s linear infinite',
        'spin-reverse': 'spinReverse 22s linear infinite',
        'shimmer': 'shimmer 2.5s infinite',
      },
      keyframes: {
        pulseGlow: {
          '0%, 100%': { opacity: '0.4', transform: 'scale(1)' },
          '50%': { opacity: '0.8', transform: 'scale(1.05)' },
        },
        float: {
          '0%, 100%': { transform: 'translateY(0px)' },
          '50%': { transform: 'translateY(-10px)' },
        },
        spinReverse: {
          '0%': { transform: 'rotate(360deg)' },
          '100%': { transform: 'rotate(0deg)' },
        },
        shimmer: {
          '0%': { backgroundPosition: '-200% 0' },
          '100%': { backgroundPosition: '200% 0' },
        },
      },
      boxShadow: {
        'pill-blue': '0 8px 25px -4px rgba(37, 99, 235, 0.4)',
        'pill-orange': '0 8px 25px -4px rgba(37, 99, 235, 0.4)',
        'pill-purple': '0 8px 25px -4px rgba(79, 70, 229, 0.4)',
        'soft-xl': '0 20px 40px -15px rgba(0, 0, 0, 0.07)',
        'card-hover': '0 22px 45px -10px rgba(0, 0, 0, 0.1)',
        'dark-card': '0 25px 50px -12px rgba(0, 0, 0, 0.7)',
      },
    },
  },
  plugins: [],
};
