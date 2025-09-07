import daisyui from 'daisyui'
import type { Config } from 'tailwindcss'

export default {
  content: ['./index.html', './src/**/*.{ts,tsx,html}'],
  plugins: [daisyui],
  daisyui: {
    themes: ['light', 'dark'],
    logs: false,
  },
} satisfies Config
