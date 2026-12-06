import { type ReactNode, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ScrollView, View } from 'react-native';

import { AppText } from '@/components/AppText';
import { ArabicText } from '@/components/ArabicText';
import { Icon } from '@/components/Icon';
import { PillTabs } from '@/components/PillTabs';
import { Tap } from '@/components/Pressable';
import { StateView } from '@/components/StateView';
import type { Bookmark } from '@/db/bookmarks';
import type { Highlight } from '@/db/highlights';
import { startsRightToLeft } from '@/lib/bidi';
import type { ReaderColors } from '@/theme/reader';

import type { LibraryBook } from '../library/library';
import { formatWhen } from '../notes/formatWhen';
import { ContentsList, type Heading } from './ContentsList';

export type PanelTab = 'notes' | 'bookmarks' | 'contents';

export type ReaderPanelProps = {
  /** 'side': the tablet's column beside the text; 'sheet': inside the phone's sheet. Either way the panel scrolls itself. */
  variant: 'side' | 'sheet';
  entry: LibraryBook;
  chapterId: string;
  tab: PanelTab;
  onTabChange: (tab: PanelTab) => void;
  onSelectChapter: (chapterId: string) => void;
  /** The open chapter's section headings (Contents), and what a tap on one does. */
  headings: readonly Heading[];
  onSelectHeading: (paragraphId: string) => void;
  /** This chapter's highlights and bookmarks (null while they load). */
  highlights: readonly Highlight[] | null;
  bookmarks: readonly Bookmark[] | null;
  onOpenHighlight: (highlight: Highlight) => void;
  onOpenBookmark: (paragraphId: string) => void;
  onAllNotes: () => void;
  /** The note being written (tablet): shown at the top of Notes. */
  editor?: ReactNode;
  colors: ReaderColors;
};

/** Text that may be Arabic or Latin, in the matching font. */
function Excerpt({ text, size, color }: { text: string; size: number; color: string }) {
  return startsRightToLeft(text) ? (
    <ArabicText font="naskh" size={size + 1} leading={1.7} numberOfLines={3} style={{ color }}>
      {text}
    </ArabicText>
  ) : (
    <AppText size={size} numberOfLines={3} style={{ color }}>
      {text}
    </AppText>
  );
}

/**
 * The reader's notes, bookmarks and contents (Tab-Reader.dc.html): a column beside the text on tablets,
 * a sheet on phones. Notes and bookmarks are this chapter's; tapping one scrolls the page to it.
 */
export function ReaderPanel({
  variant,
  entry,
  chapterId,
  tab,
  onTabChange,
  onSelectChapter,
  headings,
  onSelectHeading,
  highlights,
  bookmarks,
  onOpenHighlight,
  onOpenBookmark,
  onAllNotes,
  editor,
  colors,
}: ReaderPanelProps) {
  const { t } = useTranslation();
  // "Today" and "yesterday" are judged from when the panel opened.
  const [now] = useState(Date.now);
  const tabs: { value: PanelTab; label: string }[] = [
    { value: 'notes', label: t('reader.notes') },
    { value: 'bookmarks', label: t('reader.bookmarks') },
    { value: 'contents', label: t('reader.contents') },
  ];
  const card = {
    borderWidth: 1,
    borderColor: colors.line,
    borderRadius: 16,
    padding: 12,
    gap: 6,
  } as const;

  const notes = [...(highlights ?? [])].sort((a, b) => b.createdAt - a.createdAt);
  const notesTab = (
    <View style={{ gap: 12 }}>
      {editor}
      {highlights && notes.length === 0 && !editor ? (
        <StateView
          kind="empty"
          compact
          icon="note"
          title={t('reader.panelNotesEmpty')}
          body={t('notes.emptyBody')}
        />
      ) : null}
      {notes.map((highlight) => {
        const when = formatWhen(highlight.createdAt, now, t);
        const meta = highlight.note ? when : `${when} · ${t('notes.markOnly')}`;
        return (
          <Tap
            key={highlight.id}
            testID={`panel-note-${highlight.id}`}
            label={[highlight.anchor.quote, highlight.note ?? t('notes.markOnly'), when].join('. ')}
            onPress={() => onOpenHighlight(highlight)}
            style={card}
          >
            <AppText size={12} style={{ color: colors.ink2 }}>
              {meta}
            </AppText>
            <View
              style={{
                alignSelf: 'stretch',
                backgroundColor: colors.highlights[highlight.color],
                borderRadius: 4,
                paddingHorizontal: 4,
              }}
            >
              <Excerpt text={highlight.anchor.quote} size={14} color={colors.ink} />
            </View>
            {highlight.note ? <Excerpt text={highlight.note} size={14} color={colors.ink} /> : null}
          </Tap>
        );
      })}
      {notes.length > 0 ? (
        <Tap
          role="link"
          label={t('notes.allNotes')}
          onPress={onAllNotes}
          className="flex-row items-center self-start"
          style={{ minHeight: 40, gap: 4 }}
        >
          <AppText weight="semibold" size={14} className="text-primary">
            {t('notes.allNotes')}
          </AppText>
          <Icon name="chevron-end" size={16} tone="primary" />
        </Tap>
      ) : null}
    </View>
  );

  const bookmarksTab =
    bookmarks && bookmarks.length === 0 ? (
      <StateView
        kind="empty"
        compact
        icon="bookmark"
        title={t('reader.panelBookmarksEmpty')}
        body={t('notes.emptyBody')}
      />
    ) : (
      <View style={{ gap: 12 }}>
        {(bookmarks ?? []).map((bookmark) => (
          <Tap
            key={bookmark.id}
            label={`${bookmark.excerpt}. ${formatWhen(bookmark.createdAt, now, t)}`}
            onPress={() => onOpenBookmark(bookmark.paragraphId)}
            className="flex-row"
            style={{ ...card, gap: 10 }}
          >
            <Icon name="bookmark" size={18} tone="accent" filled />
            <View className="flex-1" style={{ gap: 4 }}>
              <AppText size={12} style={{ color: colors.ink2 }}>
                {formatWhen(bookmark.createdAt, now, t)}
              </AppText>
              <Excerpt text={bookmark.excerpt} size={14} color={colors.ink} />
            </View>
          </Tap>
        ))}
      </View>
    );

  const side = variant === 'side';
  const padding = side
    ? { paddingHorizontal: 18, paddingTop: 4, paddingBottom: 24 }
    : { paddingBottom: 12 };
  // The contents list scrolls itself (it draws only the rows on screen); notes and bookmarks scroll here.
  const body =
    tab === 'contents' ? (
      <ContentsList
        entry={entry}
        currentId={chapterId}
        headings={headings}
        onSelect={onSelectChapter}
        onHeading={onSelectHeading}
        contentContainerStyle={padding}
      />
    ) : (
      <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={padding}>
        {tab === 'notes' ? notesTab : bookmarksTab}
      </ScrollView>
    );
  const tabsBar = (
    <PillTabs label={t('reader.panel')} tabs={tabs} value={tab} onChange={onTabChange} />
  );

  if (!side) {
    return (
      <View style={{ flexShrink: 1, gap: 12 }}>
        {tabsBar}
        {body}
      </View>
    );
  }
  return (
    <View
      testID="reader-side-panel"
      accessibilityLabel={t('reader.panel')}
      style={{
        width: 360,
        borderStartWidth: 1,
        borderColor: colors.line,
        backgroundColor: colors.surface,
      }}
    >
      <View style={{ margin: 18, marginBottom: 8 }}>{tabsBar}</View>
      {body}
    </View>
  );
}
