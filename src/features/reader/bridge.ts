import { z } from 'zod';

import { reportError } from '@/lib/reportError';
import type { ArabicFont, LatinFont } from '@/theme/fonts';
import type { ReaderColors, ReaderTheme } from '@/theme/reader';

/*
 * The messages between the app and the reader page (reader-web/), both ways. The page imports only
 * the types; the app checks everything the page sends (`parsePageMessage`).
 */

/** How the page draws the text: the reader's display settings, resolved to values. */
export type ReaderLook = {
  theme: ReaderTheme;
  colors: ReaderColors;
  /** The lesson line above the text (the app's accent ink for this page colour). */
  accent: string;
  arabicFont: ArabicFont;
  latinFont: LatinFont;
  /** Arabic text size in px (a step of READER_SIZES.arabic). */
  fontSize: number;
  /** Line height factor (a step of READER_SPACING.arabic). */
  lineHeight: number;
  harakat: boolean;
  /** Side margin in px: 24 on phones, 40 on tablets, 56 on wide tablets. */
  side: number;
};

const RectSchema = z.object({
  x: z.number(),
  y: z.number(),
  width: z.number(),
  height: z.number(),
});
export type Rect = z.infer<typeof RectSchema>;

/**
 * Where a highlight is: letter offsets into each paragraph's `anchorText`, plus the quoted text and
 * 32 letters around it, so it can be found again after the book text changes (Task 7).
 */
export const AnchorSchema = z.object({
  startParagraphId: z.string(),
  startOffset: z.number().int().nonnegative(),
  endParagraphId: z.string(),
  endOffset: z.number().int().nonnegative(),
  quote: z.string(),
  prefix: z.string(),
  suffix: z.string(),
});
export type Anchor = z.infer<typeof AnchorSchema>;

export type ScrollTarget =
  { paragraphId: string; offset: number } | { progress: number } | { highlightId: string };

export type PageHighlight = {
  id: string;
  color: 0 | 1 | 2 | 3;
  anchor: Anchor;
  createdAt: number;
  hasNote: boolean;
};

export type PageParagraph = { id: string; kind: string; html: string };

/** What the app sends to the page. */
export type AppToPage =
  | {
      type: 'load';
      chapterId: string;
      /** The lesson line above the text, in the app's language. */
      kicker: string;
      /** The title over the chapter's footnotes, in the app's language. */
      footnotesTitle: string;
      paragraphs: PageParagraph[];
      notesHtml: string | null;
      look: ReaderLook;
      highlights: PageHighlight[];
      bookmarks: string[];
      target: ScrollTarget | null;
      /** Paragraphs to flash once (from "Read in book"). */
      mark: string[];
      /** Text to mark everywhere in the chapter (from search). */
      find: string | null;
    }
  | { type: 'look'; look: ReaderLook }
  | { type: 'highlights'; highlights: PageHighlight[] }
  | { type: 'bookmarks'; paragraphIds: string[] }
  | { type: 'scrollTo'; target: ScrollTarget }
  | { type: 'clearSelection' };

const PageToAppSchema = z.discriminatedUnion('type', [
  z.object({ type: z.literal('ready') }),
  z.object({ type: z.literal('loaded'), chapterId: z.string(), pages: z.number() }),
  z.object({
    type: z.literal('position'),
    chapterId: z.string(),
    paragraphId: z.string().nullable(),
    offset: z.number(),
    progress: z.number(),
    page: z.number(),
    pages: z.number(),
    visible: z.object({ first: z.string().nullable(), last: z.string().nullable() }),
  }),
  z.object({
    type: z.literal('selection'),
    anchor: AnchorSchema.nullable(),
    text: z.string(),
    rect: RectSchema.nullable(),
  }),
  z.object({ type: z.literal('tapHighlight'), id: z.string(), rect: RectSchema }),
  z.object({ type: z.literal('footnote'), number: z.number().int(), html: z.string() }),
  z.object({
    type: z.literal('resolved'),
    moved: z.array(z.object({ id: z.string(), anchor: AnchorSchema })),
    orphaned: z.array(z.string()),
    found: z.array(z.string()),
  }),
  z.object({ type: z.literal('error'), message: z.string() }),
]);

/** What the page sends to the app. */
export type PageToApp = z.infer<typeof PageToAppSchema>;

/** Reads one message from the page; anything malformed is reported and dropped. */
export function parsePageMessage(data: string): PageToApp | null {
  let value: unknown;
  try {
    value = JSON.parse(data);
  } catch (error) {
    reportError(error, 'reader.message');
    return null;
  }
  const result = PageToAppSchema.safeParse(value);
  if (result.success) return result.data;
  reportError(new Error(`Unexpected reader page message: ${data.slice(0, 200)}`), 'reader.message');
  return null;
}

/**
 * The script that hands `message` to the page (WebView `injectJavaScript`). U+2028 and U+2029 are
 * escaped: older web views end a string at them.
 */
export function toPageScript(message: AppToPage): string {
  const json = JSON.stringify(message)
    .replace(/\u2028/g, '\\u2028')
    .replace(/\u2029/g, '\\u2029');
  return `window.rosihun&&window.rosihun.receive(${json});true;`;
}
