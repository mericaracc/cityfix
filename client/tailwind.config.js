/** @type {import('tailwindcss').Config} */
// Design tokens for the v6 "clean app" look (SPEC.md): flat white cards with light
// gray borders on a near-white page, one sans-serif font and one red accent.
// Contrast (WCAG): ink 17.7:1 on white / 17.0:1 on paper; muted 7.6:1 on white /
// 7.2:1 on paper; signal 6.0:1 on white; white text on signal 6.0:1, on signal-dark 9.4:1.
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        paper: '#FAFAFA', // page background (cards are white)
        ink: '#111827', // main text (gray-900)
        muted: '#4B5563', // secondary text (gray-600)
        rule: '#E5E7EB', // card borders and dividers (gray-200; decoration only, never text)
        signal: {
          DEFAULT: '#C4161C', // Sarajevo tram red: the one accent colour
          dark: '#8F0F14', // hover and high-contrast mode
        },
      },
      fontFamily: {
        // System fonts only: the demo must work offline, so no web fonts are downloaded.
        sans: [
          'ui-sans-serif',
          'system-ui',
          '-apple-system',
          '"Segoe UI"',
          'Roboto',
          '"Helvetica Neue"',
          'Arial',
          'sans-serif',
        ],
      },
    },
  },
  plugins: [],
};
