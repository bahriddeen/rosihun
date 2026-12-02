import { useTranslation } from 'react-i18next';
import { ScrollView, View } from 'react-native';

import { AppText } from '@/components/AppText';
import { Tap } from '@/components/Pressable';
import { StateView } from '@/components/StateView';
import type { ReaderColors } from '@/theme/reader';

import type { LibraryBook } from '../library/library';
import { ContentsList } from './ContentsList';

export type SidePanelTab = 'notes' | 'bookmarks' | 'contents';

export type ReaderSidePanelProps = {
  entry: LibraryBook;
  chapterId: string;
  tab: SidePanelTab;
  onTabChange: (tab: SidePanelTab) => void;
  onSelect: (chapterId: string) => void;
  colors: ReaderColors;
};

/** Tablet reader: notes, bookmarks and contents beside the text (Tab-Reader.dc.html). */
export function ReaderSidePanel({
  entry,
  chapterId,
  tab,
  onTabChange,
  onSelect,
  colors,
}: ReaderSidePanelProps) {
  const { t } = useTranslation();
  const tabs: { value: SidePanelTab; label: string }[] = [
    { value: 'notes', label: t('reader.notes') },
    { value: 'bookmarks', label: t('reader.bookmarks') },
    { value: 'contents', label: t('reader.contents') },
  ];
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
      <View
        accessibilityRole="tablist"
        className="flex-row bg-surface2"
        style={{ margin: 18, marginBottom: 8, borderRadius: 12, padding: 3 }}
      >
        {tabs.map((item) => {
          const selected = item.value === tab;
          return (
            <Tap
              key={item.value}
              label={item.label}
              role="tab"
              selected={selected}
              onPress={() => onTabChange(item.value)}
              className={`flex-1 items-center justify-center ${selected ? 'bg-surface' : ''}`}
              style={{ height: 34, borderRadius: 9 }}
            >
              <AppText
                weight={selected ? 'semibold' : 'medium'}
                size={13}
                className={selected ? 'text-ink' : 'text-ink2'}
              >
                {item.label}
              </AppText>
            </Tap>
          );
        })}
      </View>
      <ScrollView contentContainerStyle={{ paddingHorizontal: 18, paddingBottom: 24 }}>
        {tab === 'contents' ? (
          <ContentsList entry={entry} currentId={chapterId} onSelect={onSelect} />
        ) : (
          <StateView
            kind="empty"
            compact
            icon={tab === 'notes' ? 'note' : 'bookmark'}
            title={tab === 'notes' ? t('reader.panelNotesEmpty') : t('reader.panelBookmarksEmpty')}
            body={t('notes.emptyBody')}
          />
        )}
      </ScrollView>
    </View>
  );
}
