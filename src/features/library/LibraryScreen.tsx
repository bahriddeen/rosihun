import { router, useLocalSearchParams } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { ScrollView, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { AppText } from '@/components/AppText';
import { IconButton } from '@/components/IconButton';
import { Screen } from '@/components/Screen';
import { ScreenHeader } from '@/components/ScreenHeader';
import { QueryView } from '@/content/QueryView';
import { useLayout } from '@/lib/layout';

import { openBook } from '../home/openBook';
import { paywallHref } from '../premium/access';
import { BookDetail } from './BookDetail';
import { BookList } from './BookList';
import type { LibraryBook } from './library';
import { useLibrary } from './useLibrary';

function SearchButton() {
  const { t } = useTranslation();
  return (
    <IconButton
      icon="search"
      label={t('library.searchLabel')}
      variant="outline"
      onPress={() => router.push('/search')}
    />
  );
}

function PhoneLibrary({ library }: { library: LibraryBook[] }) {
  const { t } = useTranslation();
  return (
    <Screen>
      <ScreenHeader large title={t('library.title')} actions={<SearchButton />} />
      <BookList
        library={library}
        variant="phone"
        onOpen={(entry) => openBook(entry, { wide: false })}
      />
      <View style={{ height: 24 }} />
    </Screen>
  );
}

function TabletLibrary({ library }: { library: LibraryBook[] }) {
  const { t } = useTranslation();
  const { wide } = useLayout();
  const { book } = useLocalSearchParams<{ book?: string }>();
  const selected =
    library.find((b) => b.book.id === book) ?? library.find((b) => !b.locked) ?? library[0];
  const choose = (entry: LibraryBook) => {
    if (entry.locked) router.push(paywallHref({ kind: 'book', id: entry.book.id }));
    else router.setParams({ book: entry.book.id });
  };
  return (
    <View className="flex-1 flex-row bg-bg">
      <SafeAreaView
        edges={['top']}
        className="border-line bg-surface2"
        style={{ width: wide ? 380 : 320, borderEndWidth: 1 }}
      >
        <ScrollView contentContainerStyle={{ paddingHorizontal: 20, paddingVertical: 28 }}>
          <View className="flex-row items-center justify-between">
            <AppText accessibilityRole="header" weight="semibold" size={26} className="text-ink">
              {t('library.title')}
            </AppText>
            <SearchButton />
          </View>
          <BookList
            library={library}
            variant="tablet"
            selectedId={selected?.book.id}
            onOpen={choose}
          />
        </ScrollView>
      </SafeAreaView>
      <SafeAreaView edges={['top']} className="flex-1">
        {selected ? <BookDetail bookId={selected.book.id} embedded /> : null}
      </SafeAreaView>
    </View>
  );
}

/**
 * The Library tab (Library.dc.html); on wide tablets (landscape) a split view with the selected book
 * (Tab-Library.dc.html). A tablet in portrait is too narrow for two panes and uses the list.
 */
export function LibraryScreen() {
  const { wide } = useLayout();
  const state = useLibrary();
  return (
    <QueryView
      state={state}
      render={(library) =>
        wide ? <TabletLibrary library={library} /> : <PhoneLibrary library={library} />
      }
    />
  );
}
