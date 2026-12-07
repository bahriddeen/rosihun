import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { AppText, useUiLanguage } from '@/components/AppText';
import { Tap } from '@/components/Pressable';

import type { PracticeQuestion } from './practice';
import { RichTextView } from './RichTextView';
import { TopicChip } from './sessionParts';

const SHOWN_FIRST = 2;

/**
 * The questions answered wrong or skipped (Q-Natija.dc.html): the question, the user's answer, the right
 * one and the explanation. The first two, then "Show N more".
 */
export function AnswersList({
  questions,
  answers,
}: {
  questions: readonly PracticeQuestion[];
  answers: readonly (number | null)[];
}) {
  const { t } = useTranslation();
  const naskh = useUiLanguage() === 'ar';
  const [all, setAll] = useState(false);
  const mistakes = questions
    .map((question, i) => ({ question, chosen: answers[i] ?? null }))
    .filter(({ question, chosen }) => chosen !== question.answer);
  if (mistakes.length === 0) return null;
  const shown = all ? mistakes : mistakes.slice(0, SHOWN_FIRST);
  const hidden = mistakes.length - shown.length;
  return (
    <View className="mt-5">
      <AppText weight="semibold" size={12} className="text-ink2">
        {t('result.wrongAnswers', { count: mistakes.length })}
      </AppText>
      <View className="mt-2 gap-2.5">
        {shown.map(({ question, chosen }) => (
          <View key={question.id} className="rounded-2xl border border-line bg-surface p-3.5">
            <TopicChip topic={question.topic} />
            <View className="mt-2">
              <RichTextView text={question.text} size={15} weight="semibold" naskh={naskh} />
            </View>
            <View className="mt-2.5 rounded-xl bg-wrong-bg px-3 py-2">
              <AppText size={12} className="text-wrong-ink">
                {t('result.yourAnswerLabel')}
              </AppText>
              {chosen === null ? (
                <AppText weight="medium" size={14} className="text-wrong-ink">
                  {t('result.notAnswered')}
                </AppText>
              ) : (
                <RichTextView text={question.options[chosen] ?? []} size={14} naskh={naskh} />
              )}
            </View>
            <View className="mt-2 rounded-xl bg-correct-bg px-3 py-2">
              <AppText size={12} className="text-correct-ink">
                {t('result.rightAnswerLabel')}
              </AppText>
              <RichTextView
                text={question.options[question.answer] ?? []}
                size={14}
                naskh={naskh}
              />
            </View>
            {question.explanation ? (
              <View className="mt-2.5">
                <RichTextView text={question.explanation} size={13} naskh={naskh} />
              </View>
            ) : null}
          </View>
        ))}
      </View>
      {hidden > 0 ? (
        <Tap
          label={t('result.showMore', { count: hidden })}
          onPress={() => setAll(true)}
          className="mt-2 items-center justify-center"
          style={{ minHeight: 44 }}
        >
          <AppText weight="semibold" size={14} className="text-primary">
            {t('result.showMore', { count: hidden })}
          </AppText>
        </Tap>
      ) : null}
    </View>
  );
}
