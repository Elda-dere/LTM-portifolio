/** @type {import('tailwindcss').Config} */

// Colours come from CSS variables so the same classes work in the dark and light (cream) themes.
// The values for each theme are in src/input.css.
const v = (name) => `rgb(var(--c-${name}) / <alpha-value>)`;

module.exports = {
  content: ['./index.html', './assets/js/**/*.js'],
  theme: {
    extend: {
      colors: {
        deep: { DEFAULT: v('deep'), 950: v('deep-950') }, // page background
        cream: v('cream'), // text
        forest: v('forest'), // tinted surfaces
        gold: { DEFAULT: v('gold'), light: v('gold-light') }, // buttons, lines, decoration
        accent: v('accent'), // coloured text: gold on green, forest green on cream
        ink: '#10271F' // fixed dark text on gold buttons in both themes
      },
      fontFamily: {
        serif: ['"Cormorant Garamond"', 'Georgia', 'serif'],
        sans: ['"Plus Jakarta Sans"', 'system-ui', 'sans-serif']
      }
    }
  },
  plugins: []
};
