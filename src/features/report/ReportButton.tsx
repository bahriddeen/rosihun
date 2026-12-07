import Constants from 'expo-constants';
import * as Clipboard from 'expo-clipboard';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Platform, View } from 'react-native';

import { AppText } from '@/components/AppText';
import { Button } from '@/components/Button';
import { Icon } from '@/components/Icon';
import { Tap } from '@/components/Pressable';
import { Sheet } from '@/components/Sheet';
import { useContentDb } from '@/content/ContentDbContext';
import { getQuestion } from '@/content/queries';
import { useAbout } from '@/features/about/useAbout';
import type { PracticeQuestion } from '@/features/practice/practice';
import { reportError } from '@/lib/reportError';

import { openReport, REPORT_EMAIL_FALLBACK, reportText, type ReportText } from './reportProblem';

/** The text and address shown when no mail app opens: the user copies it and sends it themselves. */
function FallbackSheet({
  text,
  address,
  onClose,
}: {
  text: ReportText | null;
  address: string | null;
  onClose: () => void;
}) {
  const { t } = useTranslation();
  const [copied, setCopied] = useState(false);
  const copy = () => {
    if (!text) return;
    Clipboard.setStringAsync(`${text.subject}\n\n${text.body}`).then(
      () => setCopied(true),
      (error: unknown) => reportError(error, 'tests.report'),
    );
  };
  return (
    <Sheet visible={text !== null} onClose={onClose} title={t('report.fallbackTitle')}>
      <AppText size={14} className="text-ink2">
        {t('report.fallbackBody')}
      </AppText>
      <AppText weight="semibold" size={15} className="mt-2 text-ink" selectable>
        {address ?? t('report.noAddress')}
      </AppText>
      <View className="mt-3 rounded-xl border border-line bg-surface2 p-3">
        <AppText size={13} className="text-ink" selectable>
          {text ? `${text.subject}\n\n${text.body}` : ''}
        </AppText>
      </View>
      <View className="mt-4 gap-2">
        <Button
          label={copied ? t('report.copied') : t('report.copy')}
          icon="copy"
          onPress={copy}
          block
        />
      </View>
    </Sheet>
  );
}

/**
 * "Report a problem" on a question: opens the phone's mail app with the question's details filled in
 * (PLAN.md §3.1 T5). During an exam the right answer stays out of the text.
 */
export function ReportButton({
  question,
  chosen,
  hideAnswer,
  chapterName = null,
}: {
  question: PracticeQuestion;
  chosen: number | null;
  hideAnswer: boolean;
  chapterName?: string | null;
}) {
  const { t } = useTranslation();
  const db = useContentDb();
  const about = useAbout();
  const address =
    REPORT_EMAIL_FALLBACK ??
    (about.status === 'ready' ? (about.data?.contacts.email ?? null) : null);
  const [fallback, setFallback] = useState<ReportText | null>(null);

  const report = async () => {
    let details: { volume: number; number: number } | null = null;
    if (question.source === 'quduri') {
      try {
        const row = await getQuestion(db, question.id);
        if (row) details = { volume: row.volume, number: row.number };
      } catch (error) {
        // The report still goes out, without the volume and number.
        reportError(error, 'tests.report');
      }
    }
    const text = reportText(
      question,
      {
        chosen,
        hideAnswer,
        details,
        chapterName,
        appVersion: Constants.expoConfig?.version ?? '—',
        platform: Platform.OS,
      },
      t,
    );
    if ((await openReport(address, text)) === 'fallback') setFallback(text);
  };

  return (
    <>
      <Tap
        label={t('report.button')}
        onPress={report}
        className="flex-row items-center self-start"
        style={{ gap: 6, minHeight: 44 }}
      >
        <Icon name="report" size={15} tone="ink2" />
        <AppText size={13} className="text-ink2">
          {t('report.button')}
        </AppText>
      </Tap>
      <FallbackSheet text={fallback} address={address} onClose={() => setFallback(null)} />
    </>
  );
}
