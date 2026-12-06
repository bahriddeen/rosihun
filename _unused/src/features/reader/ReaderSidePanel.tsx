import { useTranslation } from 'react-i18next';
import { ScrollView, View } from 'react-native';

import { PillTabs } from '@/components/PillTabs';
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
      <View style={{ margin: 18, marginBottom: 8 }}>
        <PillTabs label={t('reader.panel')} tabs={tabs} value={tab} onChange={onTabChange} />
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
