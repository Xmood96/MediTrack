import daisyui from 'daisyui'

export default {
  content: ['./index.html', './src/**/*.{ts,tsx,html}'],
  theme: {
    extend: {
      fontFamily: {
        sans: [
          'Inter',
          'ui-sans-serif',
          'system-ui',
          'Segoe UI',
          'Roboto',
          'Helvetica Neue',
          'Arial',
          'Noto Sans',
          'Apple Color Emoji',
          'Segoe UI Emoji',
          'Segoe UI Symbol',
        ],
      },
      colors: {
        primary: 'oklch(var(--p) / <alpha-value>)',
        secondary: 'oklch(var(--s) / <alpha-value>)',
        accent: 'oklch(var(--a) / <alpha-value>)',
        neutral: 'oklch(var(--n) / <alpha-value>)',
        base: {
          100: 'oklch(var(--b1) / <alpha-value>)',
          200: 'oklch(var(--b2) / <alpha-value>)',
          300: 'oklch(var(--b3) / <alpha-value>)',
        },
        info: 'oklch(var(--in) / <alpha-value>)',
        success: 'oklch(var(--su) / <alpha-value>)',
        warning: 'oklch(var(--wa) / <alpha-value>)',
        error: 'oklch(var(--er) / <alpha-value>)',
      },
    },
  },
  plugins: [daisyui],

  daisyui: {
    logs: false,
    themes: [
      {
        meditrack: {
          primary: '#6366F1', // بنفسجي
          secondary: '#06B6D4', // سماوي
          accent: '#22C55E', // أخضر
          neutral: '#1F2937',
          'base-100': '#ffffff',
          'base-200': '#F3F4F6',
          'base-300': '#E5E7EB',
          info: '#0EA5E9',
          success: '#22C55E',
          warning: '#F59E0B',
          error: '#EF4444',
        },
      },
      {
        'meditrack-dark': {
          primary: '#8B5CF6',
          secondary: '#06B6D4',
          accent: '#10B981',
          neutral: '#0B1220',
          'base-100': '#0F172A',
          'base-200': '#111827',
          'base-300': '#1F2937',
          info: '#38BDF8',
          success: '#22C55E',
          warning: '#F59E0B',
          error: '#F87171',
        },
      },
    ],
  },
}
