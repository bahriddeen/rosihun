import colors from '../../../src/theme/colors.json';

/**
 * The look of the proofreading pages: the app's own colours (src/theme/colors.json) in light and dark,
 * the app's fonts (Inter; Noto Naskh Arabic; a Quranic face for ﴿…﴾), one column on a phone.
 */

const HTML_ESCAPES: Record<string, string> = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };

export function escapeHtml(text: string): string {
  return text.replace(/[&<>"']/g, (c) => HTML_ESCAPES[c] ?? c);
}

/** Escaped text with its line breaks kept. */
export function textHtml(text: string): string {
  return escapeHtml(text).replace(/\n/g, '<br>');
}

const cssName = (key: string) => `--${key.replace(/[A-Z]/g, (c) => `-${c.toLowerCase()}`)}`;
const tokens = (palette: Record<string, string>) =>
  Object.entries(palette)
    .map(([key, value]) => `${cssName(key)}: ${value};`)
    .join(' ');

const FONTS =
  'https://fonts.googleapis.com/css2?family=Inter:wght@400;600&family=Noto+Naskh+Arabic:wght@400;600&family=Amiri+Quran&display=swap';

const STYLE = `
/* A proofreading workbook: one centred column of panels; questions show uz | tr | ar side by side. */
:root { ${tokens(colors.light)}
  --font-latin: 'Inter', system-ui, -apple-system, 'Segoe UI', sans-serif;
  --font-arabic: 'Noto Naskh Arabic', 'Geeza Pro', 'Traditional Arabic', serif;
  --font-quran: 'Amiri Quran', 'Noto Naskh Arabic', serif;
  --font-mono: ui-monospace, 'SF Mono', Menlo, Consolas, monospace; }
@media (prefers-color-scheme: dark) { :root:not([data-theme="light"]) { ${tokens(colors.dark)} color-scheme: dark; } }
:root[data-theme="dark"] { ${tokens(colors.dark)} color-scheme: dark; }
* { box-sizing: border-box; }
body { margin: 0; background: var(--bg); color: var(--ink); font: 400 1rem/1.6 var(--font-latin);
  padding-left: max(16px, env(safe-area-inset-left, 0px)); padding-right: max(16px, env(safe-area-inset-right, 0px));
  padding-block: 2rem 4rem; }
.wrap { max-width: 76rem; margin-inline: auto; display: grid; gap: 1.5rem; }
h1 { font-size: 1.75rem; line-height: 1.25; font-weight: 600; margin: 0; text-wrap: balance; }
h2 { font-size: 1.3rem; line-height: 1.35; font-weight: 600; margin: 0; text-wrap: balance; }
h3 { font-size: 1rem; line-height: 1.4; font-weight: 600; margin: 0; }
p, ul, ol { margin: 0; }
a { color: var(--primary); }
a:focus-visible { outline: 2px solid var(--focus); outline-offset: 2px; border-radius: 2px; }
.lead, .muted { color: var(--ink2); }
.lead { max-width: 65ch; }
header { display: grid; gap: .5rem; }
[lang="ar"] { font-family: var(--font-arabic); font-size: 1.15rem; line-height: 2; }
.quran { font-family: var(--font-quran); }
.id { font: .75rem/1.5 var(--font-mono); color: var(--ink2); direction: ltr; unicode-bidi: isolate; }
.label { font: 600 .7rem/1.4 var(--font-latin); letter-spacing: .06em; text-transform: uppercase; color: var(--ink2); }
.panel { background: var(--surface); border: 1px solid var(--line); border-radius: 12px; padding: 1rem 1.25rem; display: grid; gap: .75rem; min-width: 0; }
.panel ul, .panel ol { padding-inline-start: 1.25rem; display: grid; gap: .35rem; max-width: 70ch; }
.grid3 { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 1rem 1.5rem; }
.grid3 > * { min-width: 0; display: grid; gap: .5rem; align-content: start; }
@media (max-width: 760px) { .grid3 { grid-template-columns: minmax(0, 1fr); } }
.topic { display: grid; gap: .25rem; padding-bottom: .5rem; border-bottom: 2px solid var(--line-strong); }
.section-title { color: var(--accent-ink); }
.head { display: flex; flex-wrap: wrap; align-items: baseline; gap: .25rem 1rem; }
.options { list-style: none; padding: 0 !important; gap: .15rem !important; }
.options li { padding: .1rem .5rem; border-radius: 6px; }
.options li.right { background: var(--correct-bg); color: var(--correct-ink); }
.excerpt { border-top: 1px solid var(--line); padding-top: .75rem; display: grid; gap: .25rem; }
.chip { display: inline-block; font: 600 .75rem/1.6 var(--font-latin); padding: 0 .55rem; border-radius: 999px; }
.chip.ok { background: var(--correct-bg); color: var(--correct-ink); }
.chip.todo { background: var(--missed-bg); color: var(--missed-ink); }
.chip.info { background: var(--neutral-bg); color: var(--neutral-ink); }
.chapter { background: var(--surface); border: 1px solid var(--line); border-radius: 12px; padding: 1.25rem 1.5rem; min-width: 0; }
.chapter > [id]::before { content: attr(id); display: block; font: .7rem/1.4 var(--font-mono); color: var(--ink2); direction: ltr; text-align: left; }
.chapter p { margin-block: 0 .75rem; max-width: none; }
.chapter h1, .chapter h2, .chapter h3 { margin-block: 1rem .5rem; }
.chapter .footnotes { font-size: 1rem; color: var(--ink2); }
.table-wrap { overflow-x: auto; }
table { border-collapse: collapse; font-variant-numeric: tabular-nums; }
th, td { border: 1px solid var(--line); padding: .35rem .6rem; text-align: start; vertical-align: top; }
th { background: var(--surface2); font-weight: 600; }
tr.filled th { background: var(--missed-bg); color: var(--missed-ink); }
.pages { list-style: none; padding: 0 !important; display: grid; gap: .5rem; }
.stats { display: flex; flex-wrap: wrap; gap: .75rem 2rem; }
.stats div { display: grid; }
.stats b { font-size: 1.4rem; font-variant-numeric: tabular-nums; }
`;

export function page(options: { title: string; body: string; back?: boolean }): string {
  const back = options.back ?? true;
  return [
    '<!doctype html>',
    '<html lang="en">',
    '<head>',
    '<meta charset="utf-8">',
    '<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">',
    `<title>${escapeHtml(options.title)}</title>`,
    '<meta name="claude:viewport-fit-sides" content="cover">',
    `<link rel="stylesheet" href="${FONTS}">`,
    `<style>${STYLE}</style>`,
    '</head>',
    '<body>',
    '<main class="wrap">',
    back ? '<nav><a href="index.html">← All proofreading pages</a></nav>' : '',
    options.body,
    '</main>',
    '</body>',
    '</html>',
  ].join('\n');
}
