import defaultTheme from 'tailwindcss/defaultTheme.js'

export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        night: '#0B1220',
        panel: '#111A2E',
        edge: '#ffffff14',
        light: '#E6EDF7',
        muted: '#94A3B8',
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
