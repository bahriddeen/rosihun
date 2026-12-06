// Shared by the app and the reader page (reader-web/ bundles it): keep it free of app imports.
import { decodeEntities } from '../../content/text/html';

/** Harakat and the other marks the "harakat" setting hides (fatha … sukun, superscript alef). */
const MARK = /[ً-ٰٟ]/;

/**
 * A paragraph's text exactly as the reader page shows it with harakat: tags and footnote marks
 * removed, entities decoded, nothing inside the element trimmed. Highlight offsets count letters in this text.
 */
export function anchorText(html: string): string {
  // Only what is inside the paragraph's element counts: the line break after it is not text.
  return decodeEntities(
    html
      .trim()
      .replace(/<sup class="footnote-ref">[\s\S]*?<\/sup>/g, '')
      .replace(/<[^>]+>/g, ''),
  );
}

/**
 * The text as shown with harakat on or off, with both index maps: `toSource[i]` is where shown letter
 * `i` is in `text`, `toDisplay[j]` where source letter `j` shows (a hidden mark: the next shown
 * letter). Both have one extra entry for the end.
 */
export function displayText(
  text: string,
  harakat: boolean,
): { text: string; toSource: number[]; toDisplay: number[] } {
  if (harakat) {
    const identity = Array.from({ length: text.length + 1 }, (_, i) => i);
    return { text, toSource: identity, toDisplay: [...identity] };
  }
  const toSource: number[] = [];
  const toDisplay: number[] = [];
  let shown = '';
  for (let i = 0; i < text.length; i++) {
    const letter = text.charAt(i);
    toDisplay.push(shown.length);
    if (!MARK.test(letter)) {
      toSource.push(i);
      shown += letter;
    }
  }
  toDisplay.push(shown.length);
  toSource.push(text.length);
  return { text: shown, toSource, toDisplay };
}
