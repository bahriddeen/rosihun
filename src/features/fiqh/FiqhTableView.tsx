import { ScrollView, useWindowDimensions, View } from 'react-native';

import { AppText, useUiLanguage } from '@/components/AppText';
import { ArabicText } from '@/components/ArabicText';
import { MAX_CONTENT_WIDTH } from '@/components/Screen';
import type { FiqhTable } from '@/content/schema/fiqh';
import { arabicTextAlign } from '@/lib/bidi';

import { deviceEmoji } from './emoji';
import { isArabicCell, splitTitle, unfoldRepeatedColumns } from './tables';

/** Narrowest column before the table scrolls sideways instead, and the column width when it does. */
const MIN_COLUMN = 110;
const WIDE_COLUMN = 160;

type Cell = { uz: string; tr: string; ar: string };

function CellText({ text, bold, header }: { text: string; bold: boolean; header: boolean }) {
  const arabic = isArabicCell(text);
  return (
    <AppText
      weight={header || bold ? 'semibold' : 'regular'}
      size={header ? 12 : 14}
      leading={1.45}
      className={header ? 'text-ink2' : 'text-ink'}
      style={arabic ? { textAlign: arabicTextAlign(), writingDirection: 'rtl' } : undefined}
    >
      {deviceEmoji(text)}
    </AppText>
  );
}

/**
 * One reference table (Q-Jadval.dc.html): title with its Arabic name, a header row on surface2, rows,
 * then the notes. Cells are in the UI language; a table too wide for the screen scrolls sideways; a
 * table set in two halves side by side is shown as one list.
 */
export function FiqhTableView({ table }: { table: FiqhTable }) {
  const language = useUiLanguage();
  const { width } = useWindowDimensions();
  const { main, arabic } = splitTitle(table.title, language);
  const { header, rows } = unfoldRepeatedColumns(
    table.header && table.header.length > 0 ? table.header : null,
    table.rows,
  );
  const columns = Math.max(header?.length ?? 0, ...rows.map((row) => row.length));
  const available = Math.min(width, MAX_CONTENT_WIDTH) - 42;
  const wide = columns * MIN_COLUMN > available;
  const weights = columns === 2 ? [0.75, 1.25] : Array.from({ length: columns }, () => 1);
  const columnStyle = (i: number) =>
    wide ? { width: WIDE_COLUMN } : { flex: weights[i] ?? 1, minWidth: 0 };

  const row = (cells: readonly Cell[], kind: 'header' | 'body', key: number) => (
    <View
      key={key}
      className={`flex-row ${kind === 'header' ? 'bg-surface2' : key > 0 || header ? 'border-t border-line' : ''}`}
    >
      {Array.from({ length: columns }, (_, i) => (
        <View key={i} className="px-3.5 py-2" style={columnStyle(i)}>
          <CellText
            text={cells[i]?.[language] ?? ''}
            header={kind === 'header'}
            bold={kind === 'body' && i === 0}
          />
        </View>
      ))}
    </View>
  );
  const grid = (
    <View style={wide ? { width: columns * WIDE_COLUMN } : undefined}>
      {header ? row(header, 'header', -1) : null}
      {rows.map((cells, i) => row(cells, 'body', i))}
    </View>
  );

  return (
    <View className="overflow-hidden rounded-2xl border border-line bg-surface">
      {main ? (
        <View className="flex-row items-center justify-between gap-3 border-b border-line px-3.5 py-3">
          <AppText weight="semibold" size={16} className="shrink text-ink">
            {deviceEmoji(main)}
          </AppText>
          {arabic ? (
            <ArabicText font="naskh" size={19} leading={1.4} className="text-primary">
              {arabic}
            </ArabicText>
          ) : null}
        </View>
      ) : null}
      {wide ? (
        <ScrollView horizontal showsHorizontalScrollIndicator>
          {grid}
        </ScrollView>
      ) : (
        grid
      )}
      {table.notes.map((note, i) => (
        <View key={i} className="border-t border-line px-3.5 py-3">
          <AppText size={13} leading={1.55} className="text-ink2">
            {deviceEmoji(note[language])}
          </AppText>
        </View>
      ))}
    </View>
  );
}
