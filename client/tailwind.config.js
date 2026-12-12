import defaultTheme from 'tailwindcss/defaultTheme.js'

// Faint borders on dark panels need more opacity on a light background.
function border(name) {
  return `rgb(var(--${name}) / max(var(--min-border-alpha), <alpha-value>))`
}

export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        night: 'rgb(var(--night) / <alpha-value>)',
        panel: 'rgb(var(--panel) / <alpha-value>)',
        edge: 'rgb(var(--edge) / calc(var(--edge-alpha) * <alpha-value>))',
        light: 'rgb(var(--light) / <alpha-value>)',
        strong: 'rgb(var(--strong) / <alpha-value>)',
        secondary: 'rgb(var(--secondary) / <alpha-value>)',
        muted: 'rgb(var(--muted) / <alpha-value>)',
        surface: 'rgb(var(--surface) / <alpha-value>)',
        coral: 'rgb(var(--coral) / <alpha-value>)',
        cyan: 'rgb(var(--cyan) / <alpha-value>)',
        lime: 'rgb(var(--lime) / <alpha-value>)',
        violet: 'rgb(var(--violet) / <alpha-value>)',
        'on-accent': 'rgb(var(--on-accent) / <alpha-value>)',
        'coral-hover': 'rgb(var(--coral-hover) / <alpha-value>)',
        'cyan-hover': 'rgb(var(--cyan-hover) / var(--cyan-hover-alpha))',
        'cyan-ink': 'rgb(var(--cyan-ink) / <alpha-value>)',
        'lime-ink': 'rgb(var(--lime-ink) / <alpha-value>)',
        danger: 'rgb(var(--danger) / <alpha-value>)',
        'danger-ink': 'rgb(var(--danger-ink) / <alpha-value>)',
      },
      borderColor: {
        muted: border('muted'),
        coral: border('coral'),
        cyan: border('cyan'),
      },
      fontFamily: {
        sans: ['Inter', ...defaultTheme.fontFamily.sans],
      },
    },
  },
}
