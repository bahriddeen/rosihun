/** Small HTML helpers for text the app shows outside a web view (search results, generated questions). */

const ENTITIES: Record<string, string> = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ' };

/** Decodes &amp; &lt; &gt; &quot; &apos; &nbsp; and numeric entities; unknown ones are left as they are. */
export function decodeEntities(text: string): string {
  return text.replace(/&(#x[0-9a-f]+|#\d+|[a-z]+);/gi, (entity: string, name: string) => {
    if (/^#x/i.test(name)) return String.fromCodePoint(parseInt(name.slice(2), 16));
    if (name.startsWith('#')) return String.fromCodePoint(Number(name.slice(1)));
    return ENTITIES[name.toLowerCase()] ?? entity;
  });
}

/** The visible text of a stored paragraph: footnote marks and tags removed, entities decoded. */
export function htmlToPlainText(html: string): string {
  return decodeEntities(
    html
      .replace(/<sup class="footnote-ref">[\s\S]*?<\/sup>/g, '')
      .replace(/<br\s*\/?>/gi, '\n')
      .replace(/<[^>]+>/g, ''),
  ).trim();
}
