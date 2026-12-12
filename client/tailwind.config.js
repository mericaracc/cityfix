import defaultTheme from 'tailwindcss/defaultTheme.js'

export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        night: '#0B1220',
        panel: 'rgb(var(--panel) / <alpha-value>)',
        edge: 'rgb(var(--edge) / calc(var(--edge-alpha) * <alpha-value>))',
        light: '#E6EDF7',
        muted: 'rgb(var(--muted) / <alpha-value>)',
        coral: '#FF5A5F',
        cyan: '#22D3EE',
        lime: '#A3E635',
        violet: '#A78BFA',
      },
      fontFamily: {
        sans: ['Inter', ...defaultTheme.fontFamily.sans],
      },
    },
  },
}
