import { decodeEntities } from '@/content/text/html';

/**
 * The About pages (content/pages/about.*.md) come out of the content build as simple HTML. The About
 * screen draws them with the app's own components, so the HTML becomes a list of plain-text blocks.
 */
export type BlockKind = 'h1' | 'h2' | 'h3' | 'p' | 'li';
export type Block = { kind: BlockKind; text: string; arabic: boolean };

const BLOCK = /<(h[1-3]|p|li)\b[^>]*>([\s\S]*?)<\/\1>/gi;
const ARABIC_LETTER = /[؀-ۿݐ-ݿࢠ-ࣿﭐ-﷿ﹰ-\uFEFF]/g;
const OTHER_LETTER = /[A-Za-zÀ-ɏЀ-ӿ]/g;

function plain(inner: string): string {
  return decodeEntities(inner.replace(/<br\s*\/?>\s*/gi, '\n').replace(/<[^>]+>/g, '')).trim();
}

/** More Arabic letters than Latin (or Cyrillic) ones: the Bismillah, a verse, the Arabic page. */
function isArabic(text: string): boolean {
  return (text.match(ARABIC_LETTER)?.length ?? 0) > (text.match(OTHER_LETTER)?.length ?? 0);
}

export function htmlToBlocks(html: string): Block[] {
  const blocks: Block[] = [];
  for (const [, tag = '', inner = ''] of html.matchAll(BLOCK)) {
    const text = plain(inner);
    if (text !== '')
      blocks.push({ kind: tag.toLowerCase() as BlockKind, text, arabic: isArabic(text) });
  }
  return blocks;
}

export type Contacts = { email: string | null; instagram: string | null };
export type AboutParts = {
  /** Before the title: the praise and the Bismillah. */
  opening: Block[];
  title: string | null;
  body: Block[];
  /** From the paragraph that gives the e-mail address. */
  contacts: Contacts;
  /** After the contacts: the closing verse and its translation. */
  closing: Block[];
};

const EMAIL = /[\w.+-]+@[\w-]+(?:\.[\w-]+)+/;
const INSTAGRAM = /(?:^|[\s:])(?:https?:\/\/)?(?:www\.)?(?:instagram\.com)?\/([A-Za-z0-9_.]+)/m;

/** The page's parts as the About screen lays them out (About.dc.html). */
export function aboutParts(blocks: readonly Block[]): AboutParts {
  const titleAt = blocks.findIndex((block) => block.kind === 'h1');
  const opening = titleAt > 0 ? blocks.slice(0, titleAt) : [];
  const rest = blocks.slice(titleAt + 1);
  const contactAt = rest.findIndex((block) => EMAIL.test(block.text));
  const contact = rest[contactAt];
  return {
    opening,
    title: blocks[titleAt]?.text ?? null,
    body: contactAt === -1 ? rest : rest.slice(0, contactAt),
    contacts: {
      email: contact?.text.match(EMAIL)?.[0] ?? null,
      instagram: contact?.text.match(INSTAGRAM)?.[1] ?? null,
    },
    closing: contactAt === -1 ? [] : rest.slice(contactAt + 1),
  };
}
