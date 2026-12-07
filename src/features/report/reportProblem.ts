import * as Linking from 'expo-linking';
import type { TFunction } from 'i18next';

import { plainText } from '@/features/fiqh/richText';
import type { PracticeQuestion } from '@/features/practice/practice';
import { reportError } from '@/lib/reportError';

/**
 * Where reports go. Until the owner gives the admins' address, null: the e-mail on the "Who we are"
 * page is used (src/features/report/ReportButton.tsx).
 */
export const REPORT_EMAIL_FALLBACK: string | null = null;

export type ReportText = { subject: string; body: string };

export type ReportContext = {
  /** The option the user chose; null = not answered. */
  chosen: number | null;
  /** An exam in progress: the right answer is not written into the report. */
  hideAnswer: boolean;
  /** A Quduri question's volume and number, from content.db. */
  details: { volume: number; number: number } | null;
  /** A fiqh question's chapter name. */
  chapterName: string | null;
  appVersion: string;
  platform: string;
};

/** The e-mail's subject and body, in the UI language, ending with a line for the user's message. */
export function reportText(
  question: PracticeQuestion,
  context: ReportContext,
  t: TFunction,
): ReportText {
  const letters = Array.from(t('practice.letters'));
  const letter = (i: number) => letters[i] ?? String(i + 1);
  const lines = [`${t('report.id')}: ${question.id}`];
  if (context.details)
    lines.push(`${t('report.where')}: ${t('report.volumeNumber', context.details)}`);
  if (context.chapterName) lines.push(`${t('report.chapter')}: ${context.chapterName}`);
  lines.push(`${t('report.topic')}: ${question.topic.label}`, '');
  lines.push(`${t('report.question')}: ${plainText(question.text)}`);
  question.options.forEach((option, i) => lines.push(`${letter(i)}) ${plainText(option)}`));
  lines.push('');
  lines.push(
    `${t('report.right')}: ${context.hideAnswer ? t('report.hidden') : letter(question.answer)}`,
  );
  lines.push(
    `${t('report.yours')}: ${context.chosen === null ? t('report.notAnswered') : letter(context.chosen)}`,
  );
  lines.push(`${t('report.app')}: Rosihun ${context.appVersion} (${context.platform})`);
  lines.push('', t('report.message'), '');
  return { subject: t('report.subject', { id: question.id }), body: lines.join('\n') };
}

export function mailtoReport(to: string, text: ReportText): string {
  return `mailto:${to}?subject=${encodeURIComponent(text.subject)}&body=${encodeURIComponent(text.body)}`;
}

/**
 * Opens the phone's mail app with the report. 'fallback' when there is no address or no mail app:
 * the screen then shows the text with Copy.
 */
export async function openReport(
  to: string | null,
  text: ReportText,
): Promise<'opened' | 'fallback'> {
  if (!to) return 'fallback';
  const url = mailtoReport(to, text);
  try {
    if (!(await Linking.canOpenURL(url))) return 'fallback';
    await Linking.openURL(url);
    return 'opened';
  } catch (error) {
    reportError(error, 'tests.report');
    return 'fallback';
  }
}
