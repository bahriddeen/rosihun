import { router } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { FlatList, View } from 'react-native';

import { AppText } from '@/components/AppText';
import { Screen } from '@/components/Screen';
import { ScreenHeader } from '@/components/ScreenHeader';
import { StateView } from '@/components/StateView';
import { QueryView } from '@/content/QueryView';
import { type Attempt, listAttempts } from '@/db/attempts';
import { useUserQuery } from '@/db/userQuery';
import { formatDuration } from '@/features/practice/practice';
import { isolate } from '@/lib/bidi';

const pad = (n: number) => String(n).padStart(2, '0');

/** "7.12.2026, 09:05": the same in every language. */
function dateText(ms: number): string {
  const d = new Date(ms);
  return `${d.getDate()}.${d.getMonth() + 1}.${d.getFullYear()}, ${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

function HistoryRow({ attempt }: { attempt: Attempt }) {
  const { t } = useTranslation();
  const what = attempt.chapter ? t(`fiqh.chapters.${attempt.chapter}.name`) : t('history.quduri');
  const mode = t(attempt.mode === 'exam' ? 'tests.exam' : 'tests.practice');
  const percent = `${attempt.percent}%`;
  const score = t('history.score', { correct: attempt.correct, total: attempt.total });
  const time = formatDuration(attempt.finishedAt - attempt.startedAt);
  const date = dateText(attempt.finishedAt);
  return (
    <View
      testID="history-row"
      accessible
      accessibilityLabel={[what, mode, percent, score, time, date].join(', ')}
      className="flex-row items-center border-b border-line"
      style={{ gap: 12, paddingVertical: 12 }}
    >
      <View className="flex-1">
        <AppText weight="semibold" size={15} className="text-ink">
          {what}
        </AppText>
        <AppText size={12} className="mt-0.5 text-ink2">
          {`${mode} · ${isolate(date)} · ${isolate(time)}`}
        </AppText>
      </View>
      <View className="items-end">
        <AppText weight="semibold" size={17} className="text-ink">
          {percent}
        </AppText>
        <AppText size={12} className="text-ink2">
          {isolate(score)}
        </AppText>
      </View>
    </View>
  );
}

/** Past tests, newest first: what was tested, mode, score and time (Profile → Results history). */
export function HistoryScreen() {
  const { t } = useTranslation();
  const state = useUserQuery('history:attempts', (db) => listAttempts(db, {}));
  return (
    <Screen scroll={false}>
      <ScreenHeader title={t('history.title')} />
      <QueryView
        state={state}
        render={(attempts) =>
          attempts.length === 0 ? (
            <StateView
              kind="empty"
              title={t('history.emptyTitle')}
              body={t('history.emptyBody')}
              action={{ label: t('history.start'), onPress: () => router.dismissTo('/tests') }}
            />
          ) : (
            <FlatList
              data={attempts}
              keyExtractor={(attempt) => attempt.id}
              renderItem={({ item }) => <HistoryRow attempt={item} />}
              contentContainerStyle={{ paddingBottom: 24 }}
            />
          )
        }
      />
    </Screen>
  );
}
