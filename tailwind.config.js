// Colours come from src/theme/colors.json — the single source shared with src/theme/tokens.ts.
const colors = require('./src/theme/colors.json');

/** primaryTint → primary-tint (same naming as cssVariableName in src/theme/tokens.ts). */
const kebab = (token) => token.replace(/[A-Z]/g, (letter) => `-${letter.toLowerCase()}`);
/** "#0E5A47" → "14 90 71" */
const hexToTriplet = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16)).join(' ');

/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ['./app/**/*.{js,jsx,ts,tsx}', './src/**/*.{js,jsx,ts,tsx}'],
  presets: [require('nativewind/preset')],
  theme: {
    extend: {
      // e.g. `bg-surface`, `text-ink`, `border-line`, `bg-primary-tint`
      colors: Object.fromEntries(
        Object.keys(colors.light).map((token) => [
          kebab(token),
          `rgb(var(--color-${kebab(token)}) / <alpha-value>)`,
        ]),
      ),
    },
  },
  plugins: [
    // Light values as defaults. The root layout swaps in the active scheme with NativeWind's vars().
    ({ addBase }) =>
      addBase({
        ':root': Object.fromEntries(
          Object.entries(colors.light).map(([token, hex]) => [
            `--color-${kebab(token)}`,
            hexToTriplet(hex),
          ]),
        ),
      }),
  ],
};
