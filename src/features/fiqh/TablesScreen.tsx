import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ScrollView, View } from 'react-native';

import { AppText, useUiLanguage } from '@/components/AppText';
import { Icon } from '@/components/Icon';
import { Tap } from '@/components/Pressable';
import { MAX_CONTENT_WIDTH } from '@/components/Screen';
import { StateView } from '@/components/StateView';
import { getFiqhTables } from '@/content/queries';
import type { FiqhChapter, FiqhTables } from '@/content/schema/fiqh';
import { useContentQuery } from '@/content/useContentQuery';

import { ChapterPage } from './ChapterPage';
import { deviceEmoji } from './emoji';
import { FiqhTableView } from './FiqhTableView';
import { splitTitle } from './tables';

const COLUMN = { width: '100%', maxWidth: MAX_CONTENT_WIDTH, alignSelf: 'center' } as const;

function TablesPage({ data }: { data: FiqhTables }) {
  const { t } = useTranslation();
  const language = useUiLanguage();
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const selected = data.tables.find((table) => table.id === selectedId) ?? data.tables[0];
  const chips = data.tables.length > 1;
  return (
    <View className="flex-1">
      {chips ? (
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          accessibilityRole="radiogroup"
          accessibilityLabel={t('fiqh.tablesChips')}
          className="grow-0"
          contentContainerStyle={{ gap: 8, paddingHorizontal: 20, paddingVertical: 12 }}
        >
          {data.tables.map((table, i) => {
            const label = splitTitle(table.title, language).main ?? String(i + 1);
            const on = table.id === selected?.id;
            return (
              <Tap
                key={table.id}
                role="radio"
                label={label}
                selected={on}
                checked={on}
                onPress={() => setSelectedId(table.id)}
                className={`justify-center rounded-full px-3.5 ${on ? 'border-primary bg-primary-tint' : 'border-line bg-surface'}`}
                style={{ height: 36, borderWidth: on ? 1.5 : 1 }}
              >
                <AppText
                  weight={on ? 'semibold' : 'medium'}
                  size={14}
                  className={on ? 'text-primary' : 'text-ink'}
                  numberOfLines={1}
                >
                  {deviceEmoji(label)}
                </AppText>
              </Tap>
            );
          })}
        </ScrollView>
      ) : null}
      <ScrollView
        className="flex-1"
        contentContainerStyle={{
          paddingHorizontal: 20,
          paddingTop: chips ? 0 : 16,
          paddingBottom: 28,
        }}
      >
        <View style={COLUMN} className="gap-3.5">
          {data.intro.length > 0 ? (
            <View className="flex-row items-start gap-2.5 rounded-[14px] bg-surface2 px-3.5 py-3">
              <Icon name="info" size={18} tone="ink2" />
              <View className="flex-1 gap-1.5">
                {data.intro.map((paragraph, i) => (
                  <AppText key={i} size={13} leading={1.5} className="text-ink2">
                    {deviceEmoji(paragraph[language])}
                  </AppText>
                ))}
              </View>
            </View>
          ) : null}
          {selected ? <FiqhTableView key={selected.id} table={selected} /> : null}
        </View>
      </ScrollView>
    </View>
  );
}

function Tables({ chapter }: { chapter: FiqhChapter }) {
  const { t } = useTranslation();
  const tables = useContentQuery(`fiqh-tables:${chapter}`, (db) => getFiqhTables(db, chapter));
  if (tables.status === 'loading') return <StateView kind="loading" />;
  if (tables.status === 'error')
    return <StateView kind="error" action={{ label: t('common.retry'), onPress: tables.retry }} />;
  if (tables.data === null) return <StateView kind="empty" />;
  return <TablesPage data={tables.data} />;
}

/** A fiqh chapter's reference tables (Q-Jadval.dc.html): one chip per table, intro, the table. */
export function TablesScreen() {
  return <ChapterPage active="tables">{(chapter) => <Tables chapter={chapter} />}</ChapterPage>;
}
