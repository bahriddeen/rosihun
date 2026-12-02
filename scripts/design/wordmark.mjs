// One-off converter: turns the logo lettering into SVG paths, so the app needs neither Cinzel nor
// Noto Kufi Arabic (docs/PLAN.md §6). It ran once on 2 Dec 2026; the output is pasted into
// src/components/Logo.tsx. Kept for reference, in case the lettering ever changes.
//
// Text is shaped with HarfBuzz (the engine browsers and phones use), so the Arabic letters join exactly
// as they do on screen (opentype.js was tried first: it left «س» and «خ» unjoined). The fonts and
// harfbuzzjs are not project dependencies. Install them in a temporary folder and pass it:
//   npm install @expo-google-fonts/cinzel @expo-google-fonts/noto-kufi-arabic harfbuzzjs   (in <dir>)
//   node scripts/design/wordmark.mjs <dir>
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';

const dir = process.argv[2];
if (!dir) {
  console.error('usage: node scripts/design/wordmark.mjs <folder with the fonts and harfbuzzjs installed>');
  process.exit(1);
}
const require = createRequire(join(dir, 'package.json'));
const hb = await import(pathToFileURL(join(dir, 'node_modules/harfbuzzjs/dist/index.mjs')).href);

const SIZE = 100;
const WORDS = [
  // Design: Cinzel 700, letter-spacing 0.02em (Home.dc.html, Main.dc.html).
  { name: 'latin', font: '@expo-google-fonts/cinzel/700Bold/Cinzel_700Bold.ttf', text: 'ROSIHUN', letterSpacing: 0.02 },
  // Design: Noto Kufi Arabic 500 (Main.dc.html, Brand.dc.html).
  { name: 'arabic', font: '@expo-google-fonts/noto-kufi-arabic/500Medium/NotoKufiArabic_500Medium.ttf', text: 'راسخون', letterSpacing: 0 },
];

const round = (value) => Math.round(value * 10) / 10;
const COMMAND = /[MLQCZ]/;

/** Splits SVG path data into commands with their numbers. */
function parsePath(d) {
  const tokens = d.match(/[MLQCZ]|-?\d*\.?\d+(?:e-?\d+)?/g) ?? [];
  const commands = [];
  for (const token of tokens) {
    if (COMMAND.test(token)) commands.push({ type: token, values: [] });
    else commands.at(-1).values.push(Number(token));
  }
  return commands;
}

const writePath = (commands) =>
  commands.map((c) => c.type + c.values.map((v) => String(round(v))).join(' ')).join('');

for (const word of WORDS) {
  const face = new hb.Face(new hb.Blob(readFileSync(require.resolve(word.font))));
  const font = new hb.Font(face);
  const buffer = new hb.Buffer();
  buffer.addText(word.text);
  buffer.guessSegmentProperties();
  hb.shape(font, buffer);
  const scale = SIZE / face.upem;
  const spacing = word.letterSpacing * face.upem;
  const infos = buffer.getGlyphInfos();
  const positions = buffer.getGlyphPositions();

  // Glyph outlines are in font units with y pointing up; the screen's y points down.
  let pen = 0;
  const commands = [];
  for (const [index, info] of infos.entries()) {
    const { xAdvance, xOffset, yOffset } = positions[index];
    for (const c of parsePath(font.glyphToPath(info.codepoint))) {
      commands.push({
        type: c.type,
        values: c.values.map((v, i) => (i % 2 === 0 ? (v + pen + xOffset) * scale : -(v + yOffset) * scale)),
      });
    }
    pen += xAdvance + spacing;
  }

  // Shift the drawing so its box starts at 0,0 (the viewBox origin).
  const xs = commands.flatMap((c) => c.values.filter((_, i) => i % 2 === 0));
  const ys = commands.flatMap((c) => c.values.filter((_, i) => i % 2 === 1));
  const minX = Math.min(...xs);
  const minY = Math.min(...ys);
  for (const c of commands) c.values = c.values.map((v, i) => (i % 2 === 0 ? v - minX : v - minY));
  const viewBox = `0 0 ${Math.ceil(Math.max(...xs) - minX)} ${Math.ceil(Math.max(...ys) - minY)}`;
  console.log(JSON.stringify({ name: word.name, viewBox, d: writePath(commands) }));
}
