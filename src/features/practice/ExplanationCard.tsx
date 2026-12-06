import { router } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { AppText } from '@/components/AppText';
import { ArabicText } from '@/components/ArabicText';
import { Icon } from '@/components/Icon';
import { Tap } from '@/components/Pressable';
import { plainText } from '@/features/fiqh/richText';

import type { PracticeExcerpt, PracticeQuestion } from './practice';
import { RichTextView } from './RichTextView';

function ExcerptLink({ excerpt }: { excerpt: PracticeExcerpt }) {
  const { t } = useTranslation();
  const link = excerpt.link;
  if (link === null) {
    // The teachers' own wording, not found in the book files: the yellow "!" (owner's decision, 26 Nov).
    return (
      <View className="mt-2 flex-row items-center gap-2 self-start rounded-lg bg-missed-bg px-2 py-1">
        <Icon name="warn" size={16} tone="missedInk" />
        <AppText weight="medium" size={12} className="shrink text-missed-ink">
          {t('practice.notInBook')}
        </AppText>
      </View>
    );
  }
  const label = t('practice.readInBook');
  return (
    <Tap
      role="link"
      label={label}
      onPress={() =>
        router.push({
          pathname: '/reader/[chapterId]',
          params: {
            chapterId: link.chapterId,
            paragraph: link.paragraphIds[0] ?? '',
            mark: link.paragraphIds.join(','),
          },
        })
      }
      className="mt-1 flex-row items-center gap-1.5 self-start"
      style={{ minHeight: 44 }}
    >
      <Icon name="books" size={16} tone="primary" />
      <AppText weight="semibold" size={13} className="text-primary">
        {label}
      </AppText>
    </Tap>
  );
}

function Excerpt({ title, excerpt }: { title: string; excerpt: PracticeExcerpt }) {
  return (
    <View className="mt-3 border-t border-line pt-3">
      <AppText weight="semibold" size={12} className="text-ink2">
        {title}
      </AppText>
      <ArabicText font="naskh" size={19} className="mt-1 text-ink">
        {excerpt.text}
      </ArabicText>
      <ExcerptLink excerpt={excerpt} />
    </View>
  );
}

export type ExplanationCardProps = { question: PracticeQuestion; chosen: number; naskh: boolean };

/**
 * After answering (practice mode): right or wrong with the right answer, the fiqh explanation, and for
 * Quduri questions the passage and the al-Jawhara commentary with "Read in book".
 */
export function ExplanationCard({ question, chosen, naskh }: ExplanationCardProps) {
  const { t } = useTranslation();
  const right = chosen === question.answer;
  const answer = plainText(question.options[question.answer] ?? []);
  return (
    <View className="mt-3.5 rounded-2xl border border-line bg-surface p-3.5">
      <View className="flex-row items-center gap-2">
        <Icon name={right ? 'check' : 'info'} size={18} tone={right ? 'correctInk' : 'wrongInk'} />
        <AppText
          weight="semibold"
          size={14}
          className={`shrink ${right ? 'text-correct-ink' : 'text-wrong-ink'}`}
        >
          {right ? t('practice.correct') : t('practice.wrong', { answer })}
        </AppText>
      </View>
      {question.explanation ? (
        <View className="mt-1.5">
          <RichTextView text={question.explanation} size={14} naskh={naskh} leading={1.55} />
        </View>
      ) : null}
      {question.passage ? (
        <Excerpt title={t('practice.passage')} excerpt={question.passage} />
      ) : null}
      {question.commentary ? (
        <Excerpt title={t('practice.commentary')} excerpt={question.commentary} />
      ) : null}
    </View>
  );
}
