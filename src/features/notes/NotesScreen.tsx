import { useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ScrollView, View } from 'react-native';

import { AppText, useUiLanguage } from '@/components/AppText';
import { FilterChip } from '@/components/Chip';
import { IconButton } from '@/components/IconButton';
import { Tap } from '@/components/Pressable';
import { Screen } from '@/components/Screen';
import { ScreenHeader } from '@/components/ScreenHeader';
import { StateView } from '@/components/StateView';
import { QueryView } from '@/content/QueryView';
import { READER_THEMES } from '@/theme/reader';
import { useColors } from '@/theme/useColors';

import { useLibrary } from '../library/useLibrary';

type Filter = 'all' | 'withNote' | 'highlights' | 'bookmarks';
const FILTERS: readonly Filter[] = ['all', 'withNote', 'highlights', 'bookmarks'];
const COLOURS = ['yellow', 'green', 'blue', 'rose'] as const;

/** Notes, highlights and bookmarks of a book (Notes.dc.html). Empty until Phase 3 adds them. */
export function NotesScreen() {
  const { t } = useTranslation();
  const language = useUiLanguage();
  const colors = useColors();
  const { book } = useLocalSearchParams<{ book?: string }>();
  const state = useLibrary();
  const [filter, setFilter] = useState<Filter>('all');
  const [colours, setColours] = useState<readonly (typeof COLOURS)[number][]>([]);
  return (
    <Screen edges={['top', 'bottom']}>
      <QueryView
        state={state}
        render={(library) => {
          const entry = library.find((b) => b.book.id === book);
          return (
            <View className="flex-1">
              <ScreenHeader
                title={t('notes.title')}
                subtitle={entry ? entry.book.titles[language] : t('notes.allBooks')}
                actions={
                  <IconButton
                    icon="search"
                    label={t('notes.search')}
                    disabled
                    onPress={() => undefined}
                  />
                }
              />
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={{ gap: 8, paddingTop: 12 }}
              >
                {FILTERS.map((item) => (
                  <FilterChip
                    key={item}
                    label={t(`notes.${item}`, { count: 0 })}
                    selected={filter === item}
                    onPress={() => setFilter(item)}
                  />
                ))}
              </ScrollView>
              <View className="flex-row items-center" style={{ gap: 10, paddingTop: 12 }}>
                <AppText size={12} className="text-ink2">
                  {t('notes.colour')}
                </AppText>
                {COLOURS.map((colour, i) => {
                  const checked = colours.includes(colour);
                  return (
                    <Tap
                      key={colour}
                      label={t(`notes.${colour}`)}
                      role="checkbox"
                      checked={checked}
                      onPress={() =>
                        setColours((list) =>
                          checked ? list.filter((c) => c !== colour) : [...list, colour],
                        )
                      }
                      style={{
                        width: 28,
                        height: 28,
                        borderRadius: 14,
                        backgroundColor: READER_THEMES.light.highlights[i],
                        borderWidth: checked ? 2 : 0,
                        borderColor: colors.primary,
                      }}
                    />
                  );
                })}
              </View>
              {/* The screen scrolls, so there is no height to centre in: space it from the filters. */}
              <View style={{ paddingTop: 48 }}>
                <StateView
                  kind="empty"
                  icon="note"
                  title={t('notes.empty')}
                  body={t('notes.emptyBody')}
                  compact
                />
              </View>
            </View>
          );
        }}
      />
    </Screen>
  );
}
