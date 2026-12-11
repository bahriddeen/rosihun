/**
 * Cleans text taken from the client's Word and Excel files before it is stored or compared.
 * Display-safe: it only removes characters nobody can see and tidies spaces.
 */

// Zero-width spaces and joiners, left-to-right / right-to-left marks (U+200B–U+200F),
// bidi embeddings and overrides (U+202A–U+202E), bidi isolates (U+2066–U+2069),
// byte-order mark (U+FEFF), Arabic letter mark (U+061C), soft hyphen (U+00AD).
const INVISIBLE = /[\u200B-\u200F\u202A-\u202E\u2066-\u2069\uFEFF\u061C\u00AD]/g;

export function cleanText(text: string): string {
  return text
    .normalize('NFC')
    .replace(INVISIBLE, '')
    .replace(/\r\n?/g, '\n')
    .replace(/[ \t]/g, ' ')
    .replace(/ {2,}/g, ' ')
    .replace(/ *\n */g, '\n')
    .trim();
}
