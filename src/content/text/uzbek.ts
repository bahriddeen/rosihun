/**
 * Converts Uzbek content from the current official spelling (oʻ gʻ sh ch) to the new letters
 * the app's design uses (ö ğ ş ç) — decision Q5 in docs/PLAN.md.
 * The tutuq belgisi ʼ (U+02BC) is a separate sign and is never changed.
 */

export type UzbekChange = { from: string; to: string };

// The marks typed after o / g in the current spelling: ʻ (U+02BB), ‘ (U+2018), ' and `.
const OKINA = "[ʻ‘'`]";
const O_G_WITH_MARK = new RegExp(`([oOgG])${OKINA}`, 'g');
const NEW_O_G: Record<string, string> = { o: 'ö', O: 'Ö', g: 'ğ', G: 'Ğ' };

// A word: letters and combining marks, plus every apostrophe-like sign, so "boʻlgan" or "Qurʼon"
// stays one word.
const WORD = /[\p{L}\p{M}ʻʼ‘’'`]+/gu;

// Web addresses, e-mail addresses, handles and paths: chunks with @ or ://, a domain such as
// www.irshod.uz, or a chunk that starts with / (a handle such as /irshodmadrasasi). They are never
// converted, or the links would break. A slash between two words ("qo‘y/echki") is ordinary text.
const CHUNK = '[^\\s,;()«»"]';
const ADDRESS = new RegExp(
  `${CHUNK}*(?:@|://|\\.(?:uz|com|org|net|app|tr|io)\\b)${CHUNK}*|(?<![\\p{L}\\p{M}\\d])/${CHUNK}+`,
  'giu',
);

// "mash" (wiping in ablution, Arabic مسح) is m-a-s-h with s and h as separate letters, so it keeps "sh"
// with its suffixes (owner, 26 Nov 2026). The same for "Mushaf" (a copy of the Quran, Arabic مصحف) and its
// suffixed forms (owner, 27 Nov 2026). Words from Arabic ش (Mashkuk, mashaqqat, mushoʼ) still become ş.
const KEEP_SH = /^(mash(ga|ni|i|da|dan|ning|lar|lari|larini|ini)?|mushaf\p{L}*)$/iu;

function convertWord(word: string): string {
  if (KEEP_SH.test(word)) return word;
  return word
    .replace(O_G_WITH_MARK, (_, letter: string) => NEW_O_G[letter] ?? letter)
    .replace(/sh/g, 'ş')
    .replace(/S[hH]/g, 'Ş')
    .replace(/ch/g, 'ç')
    .replace(/C[hH]/g, 'Ç');
}

function convertWords(text: string, changes: UzbekChange[]): string {
  return text.replace(WORD, (word) => {
    const to = convertWord(word);
    if (to !== word) changes.push({ from: word, to });
    return to;
  });
}

export function toNewUzbek(text: string): { text: string; changes: UzbekChange[] } {
  const changes: UzbekChange[] = [];
  let converted = '';
  let last = 0;
  for (const match of text.matchAll(ADDRESS)) {
    converted += convertWords(text.slice(last, match.index), changes) + match[0];
    last = match.index + match[0].length;
  }
  converted += convertWords(text.slice(last), changes);
  return { text: converted, changes };
}

/** Words with ʼ (U+02BC) right after o or g: most likely a mistyped ʻ, so the client should check them. */
export function findUzbekDoubts(text: string): string[] {
  return (text.match(WORD) ?? []).filter((word) => /[oOgG]ʼ/.test(word));
}
