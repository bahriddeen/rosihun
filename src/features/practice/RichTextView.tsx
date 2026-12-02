import { type TextStyle, View } from 'react-native';

import { AppText, useUiLanguage } from '@/components/AppText';
import { deviceEmoji } from '@/features/fiqh/emoji';
import type { RichText, TextPart } from '@/features/fiqh/richText';
import { arabicTextAlign, paragraphDirectionMark } from '@/lib/bidi';
import { arabicFontFamily, type FontWeight } from '@/theme/fonts';

export type RichTextViewProps = {
  text: RichText;
  /** The design's (Latin) px size. */
  size: number;
  weight?: FontWeight;
  /** The whole text is Arabic content (questions in the Arabic UI): set in Noto Naskh, right to left. */
  naskh?: boolean;
  leading?: number;
  className?: string;
};

const NASKH_SCALE = 1.2;

/**
 * Question text with its marks (generated fiqh questions): bold parts in the bold face, Arabic quotes
 * in Noto Naskh, and the family picture (a line of emoji) on its own larger line.
 */
export function RichTextView({
  text,
  size,
  weight = 'regular',
  naskh = false,
  leading = 1.45,
  className = 'text-ink',
}: RichTextViewProps) {
  const language = useUiLanguage();
  const boldWeight = (w: FontWeight) => (w === 'regular' || w === 'medium' ? 'regular' : 'bold');
  const naskhStyle: TextStyle | undefined = naskh
    ? {
        fontFamily: arabicFontFamily('naskh', boldWeight(weight)),
        fontSize: Math.round(size * NASKH_SCALE),
        lineHeight: Math.round(size * NASKH_SCALE * 1.8),
        writingDirection: 'rtl',
        textAlign: arabicTextAlign(),
      }
    : undefined;
  // Each part is an AppText (which sets the UI font), so Naskh text names its face on every part.
  const partStyle = (part: TextPart): TextStyle | undefined => {
    if (naskh)
      return { fontFamily: arabicFontFamily('naskh', part.bold ? 'bold' : boldWeight(weight)) };
    if (part.arabic)
      return {
        fontFamily: arabicFontFamily('naskh', part.bold ? 'bold' : 'regular'),
        fontSize: Math.round(size * (language === 'ar' ? 1.1 : 1.25)),
      };
    return undefined;
  };

  // Runs of inline parts, broken by figures (which get a line of their own). Emoji an older Android
  // cannot draw (the family pictures' 🧒 🧑…) become look-alikes, as on the chapter's other screens.
  const blocks: { figure: boolean; parts: TextPart[] }[] = [];
  for (const raw of text) {
    const part = { ...raw, text: deviceEmoji(raw.text) };
    const figure = part.figure === true;
    const last = blocks[blocks.length - 1];
    if (last && !figure && !last.figure) last.parts.push(part);
    else blocks.push({ figure, parts: [part] });
  }
  const render = (block: (typeof blocks)[number], key?: number) =>
    block.figure ? (
      <AppText
        key={key}
        className={className}
        style={{
          fontSize: Math.round(size * 1.6),
          lineHeight: Math.round(size * 2.2),
          textAlign: 'center',
        }}
      >
        {block.parts.map((part) => part.text).join('')}
      </AppText>
    ) : (
      <AppText
        key={key}
        weight={weight}
        size={size}
        leading={leading}
        className={className}
        style={naskhStyle}
      >
        {/* Keeps the line in the UI's direction when it starts with a word of the other script. */}
        {paragraphDirectionMark(
          block.parts.map((part) => part.text).join(''),
          naskh ? true : undefined,
        )}
        {block.parts.map((part, i) => (
          <AppText key={i} weight={part.bold ? 'bold' : weight} style={partStyle(part)}>
            {part.text}
          </AppText>
        ))}
      </AppText>
    );

  const [only] = blocks;
  if (blocks.length === 1 && only) return render(only);
  return <View className="gap-2">{blocks.map(render)}</View>;
}
