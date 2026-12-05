/** @type {import('tailwindcss').Config} */
// Design tokens for the v4 "Swiss + Broadsheet" look (SPEC.md).
// Contrast on the paper colour (WCAG): ink 16.7:1, muted 7.4:1, signal 5.5:1;
// white text on signal 6.0:1, on signal-dark 9.4:1.
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        paper: '#F4F4F1', // off-white page background
        ink: '#141414', // text and hairline rules
        muted: '#4F4F4F', // secondary text
        rule: '#BEBEB8', // light rules between list rows (decoration only, never text)
        signal: {
          DEFAULT: '#C4161C', // Sarajevo tram red: the one accent colour
          dark: '#8F0F14', // hover and high-contrast mode
        },
      },
      fontFamily: {
        // System fonts only: the demo must work offline, so no web fonts are downloaded.
        sans: ['"Helvetica Neue"', 'Helvetica', 'Arial', 'sans-serif'],
        serif: ['Georgia', '"Times New Roman"', 'serif'],
      },
      letterSpacing: {
        label: '0.12em', // uppercase micro-labels and kickers
      },
      borderRadius: {
        DEFAULT: '2px', // square look: `rounded` is the largest corner used
      },
    },
  },
  plugins: [],
};
