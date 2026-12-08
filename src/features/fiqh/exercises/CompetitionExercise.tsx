import { router } from 'expo-router';
import { useCallback, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ScrollView, View } from 'react-native';

import { AppText, useUiLanguage } from '@/components/AppText';
import { Button } from '@/components/Button';
import { FilterChip } from '@/components/Chip';
import { ProgressBar } from '@/components/ProgressBar';
import { MAX_CONTENT_WIDTH } from '@/components/Screen';
import { Segmented } from '@/components/Segmented';
import { StateView } from '@/components/StateView';
import type { FiqhChapter } from '@/content/schema/fiqh';
import { OptionButton } from '@/features/practice/OptionButton';
import { RichTextView } from '@/features/practice/RichTextView';
import { TopicChip } from '@/features/practice/sessionParts';
import { isolate } from '@/lib/bidi';
import { reportError } from '@/lib/reportError';
import { useColors } from '@/theme/useColors';

import { deviceEmoji } from '../emoji';
import { testCategories } from '../questions';
import { plainText } from '../richText';
import { createRng, randomSeed } from '../rng';
import {
  answerCompetition,
  buildCompetition,
  type Competition,
  currentTeam,
  isOver,
  nextTurn,
  PER_TEAM,
  startCompetition,
  TEAM_COUNTS,
  winners,
} from './competition';

const COLUMN = { width: '100%', maxWidth: MAX_CONTENT_WIDTH, alignSelf: 'center' } as const;

/** Each team's colour, from the design tokens (Q-Musobaqa.dc.html): green, blue, red, gold. */
function useTeamColors(): string[] {
  const colors = useColors();
  return [colors.primary, colors.blueInk, colors.redInk, colors.accentInk];
}

function Scoreboard({ state, showTurn }: { state: Competition; showTurn: boolean }) {
  const { t } = useTranslation();
  const colors = useColors();
  const teamColors = useTeamColors();
  const turn = showTurn ? currentTeam(state) : -1;
  return (
    <View
      testID="scoreboard"
      accessibilityLabel={t('fiqh.exercise.scoreboard')}
      className="flex-row"
      style={{ gap: 8 }}
    >
      {state.points.map((points, i) => {
        const team = t('fiqh.exercise.teamN', { n: i + 1 });
        const color = teamColors[i] ?? colors.primary;
        const now = i === turn;
        const label = t('fiqh.exercise.teamScore', { team, points });
        return (
          <View
            key={team}
            testID={`team-${i}`}
            accessible
            accessibilityLabel={now ? `${label}, ${t('fiqh.exercise.raceTurnNow')}` : label}
            className="flex-1 items-center rounded-2xl py-2.5"
            style={{
              backgroundColor: now ? color : colors.surface,
              borderColor: now ? color : colors.line,
              borderWidth: now ? 1.5 : 1,
            }}
          >
            <AppText
              weight="semibold"
              size={13}
              style={{ color: now ? colors.onPrimary : color }}
              numberOfLines={1}
            >
              {team}
            </AppText>
            <AppText weight="bold" size={22} style={{ color: now ? colors.onPrimary : color }}>
              {points}
            </AppText>
            <AppText size={11} style={{ color: now ? colors.onPrimary : colors.ink2 }}>
              {t('fiqh.exercise.points')}
            </AppText>
          </View>
        );
      })}
    </View>
  );
}

function Setup({
  chapter,
  onStart,
}: {
  chapter: FiqhChapter;
  onStart: (game: Competition) => void;
}) {
  const { t } = useTranslation();
  const language = useUiLanguage();
  const topics = testCategories(chapter, language);
  const [teams, setTeams] = useState<string>('2');
  const [perTeam, setPerTeam] = useState<string>('5');
  const [selected, setSelected] = useState<string[]>(() => topics.map((topic) => topic.key));
  const [failed, setFailed] = useState(false);
  const all = selected.length === topics.length;
  // Built here with the seed Start uses, so the total is the game's real length (topics can run out).
  const [seed] = useState(randomSeed);
  const build = useCallback(
    () =>
      buildCompetition(
        chapter,
        selected,
        language,
        Number(teams),
        Number(perTeam),
        createRng(seed),
      ),
    [chapter, selected, language, teams, perTeam, seed],
  );
  const total = useMemo(() => {
    try {
      return build().length;
    } catch (error) {
      reportError(error, 'fiqh.competition.count');
      return Number(teams) * Number(perTeam);
    }
  }, [build, teams, perTeam]);

  const start = () => {
    try {
      onStart(startCompetition(build(), Number(teams)));
    } catch (error) {
      reportError(error, 'fiqh.competition');
      setFailed(true);
    }
  };
  if (failed)
    return (
      <StateView
        kind="error"
        action={{ label: t('common.retry'), onPress: () => setFailed(false) }}
      />
    );

  return (
    <View className="flex-1">
      <ScrollView
        className="flex-1"
        contentContainerStyle={{ paddingHorizontal: 20, paddingTop: 14, paddingBottom: 24 }}
      >
        <View style={COLUMN}>
          <AppText size={14} leading={1.5} className="text-ink2">
            {t('fiqh.exercise.raceHelp')}
          </AppText>
          <AppText weight="semibold" size={13} className="mt-4 text-ink2">
            {t('fiqh.exercise.teams')}
          </AppText>
          <View className="mt-2">
            <Segmented
              label={t('fiqh.exercise.teams')}
              value={teams}
              onChange={setTeams}
              options={TEAM_COUNTS.map((n) => ({ value: String(n), label: String(n) }))}
            />
          </View>
          <AppText weight="semibold" size={13} className="mt-4 text-ink2">
            {t('fiqh.exercise.perTeam')}
          </AppText>
          <View className="mt-2">
            <Segmented
              label={t('fiqh.exercise.perTeam')}
              value={perTeam}
              onChange={setPerTeam}
              options={PER_TEAM.map((n) => ({ value: String(n), label: String(n) }))}
            />
          </View>
          <View className="mt-4 flex-row items-center justify-between">
            <AppText weight="semibold" size={13} className="text-ink2">
              {t('fiqh.exercise.topicsLabel')}
            </AppText>
            <Button
              label={all ? t('fiqh.test.clearAll') : t('fiqh.test.selectAll')}
              variant="ghost"
              onPress={() => setSelected(all ? [] : topics.map((topic) => topic.key))}
            />
          </View>
          <View className="mt-1 flex-row flex-wrap" style={{ gap: 8 }}>
            {topics.map((topic) => (
              <FilterChip
                key={topic.key}
                label={topic.name}
                selected={selected.includes(topic.key)}
                onPress={() =>
                  setSelected(
                    selected.includes(topic.key)
                      ? selected.filter((key) => key !== topic.key)
                      : topics
                          .map((c) => c.key)
                          .filter((k) => k === topic.key || selected.includes(k)),
                  )
                }
              />
            ))}
          </View>
          <AppText size={13} className="mt-4 text-ink2">
            {t('fiqh.exercise.raceTotal', { count: total })}
          </AppText>
        </View>
      </ScrollView>
      <View className="border-t border-line bg-bg px-5 pb-2 pt-3">
        <View style={COLUMN}>
          <Button
            label={selected.length > 0 ? t('fiqh.exercise.raceStart') : t('fiqh.test.chooseTopic')}
            size="lg"
            icon="trophy"
            disabled={selected.length === 0}
            onPress={start}
            block
          />
        </View>
      </View>
    </View>
  );
}

function Play({
  state,
  onChange,
  onFinish,
}: {
  state: Competition;
  onChange: (state: Competition) => void;
  onFinish: () => void;
}) {
  const { t } = useTranslation();
  const naskh = useUiLanguage() === 'ar';
  const question = state.questions[state.index];
  if (!question) return null;
  const team = t('fiqh.exercise.teamN', { n: currentTeam(state) + 1 });
  const nextTeam = t('fiqh.exercise.teamN', { n: ((state.index + 1) % state.teams) + 1 });
  const answered = state.answered !== null;
  const right = state.answered === question.answer;
  const letters = Array.from(t('practice.letters'));
  const last = state.index === state.questions.length - 1;
  const total = state.questions.length;
  return (
    <View className="flex-1">
      <ScrollView
        className="flex-1"
        contentContainerStyle={{ paddingHorizontal: 20, paddingTop: 14, paddingBottom: 20 }}
      >
        <View style={COLUMN}>
          <Scoreboard state={state} showTurn />
          <View className="mt-3 flex-row items-center justify-between">
            <AppText weight="semibold" size={14} className="text-ink">
              {t('fiqh.exercise.turn', { team })}
            </AppText>
            <AppText size={13} className="text-ink2">
              {t('fiqh.exercise.questionOf', {
                fraction: isolate(`${state.index + 1} / ${total}`),
              })}
            </AppText>
          </View>
          <View className="mt-2">
            <ProgressBar
              value={state.index / total}
              label={t('fiqh.exercise.questionOf', {
                fraction: isolate(`${state.index + 1} / ${total}`),
              })}
              height={4}
            />
          </View>
          <View className="mt-3">
            <TopicChip topic={question.topic} />
          </View>
          <View className="mt-2">
            <RichTextView text={question.text} size={18} weight="semibold" naskh={naskh} />
          </View>
          <View className="mt-3.5 gap-2.5">
            {question.options.map((text, i) => (
              <OptionButton
                key={i}
                letter={letters[i] ?? String(i + 1)}
                text={text}
                state={
                  !answered
                    ? 'idle'
                    : i === question.answer
                      ? 'correct'
                      : i === state.answered
                        ? 'wrong'
                        : 'idle'
                }
                mark={
                  !answered
                    ? null
                    : i === question.answer
                      ? t('practice.correctAnswer')
                      : i === state.answered
                        ? t('practice.yourAnswer')
                        : null
                }
                chosen={state.answered === i}
                disabled={answered}
                naskh={naskh}
                onPress={() => onChange(answerCompetition(state, i))}
              />
            ))}
          </View>
          {answered ? (
            <View
              accessibilityLiveRegion="polite"
              className={`mt-3 rounded-2xl border px-3.5 py-3 ${right ? 'border-correct-line bg-correct-bg' : 'border-wrong-line bg-wrong-bg'}`}
            >
              <AppText
                weight="semibold"
                size={14}
                className={right ? 'text-correct-ink' : 'text-wrong-ink'}
              >
                {right
                  ? t('fiqh.exercise.raceRight', { team })
                  : t('fiqh.exercise.raceWrong', {
                      answer: plainText(question.options[question.answer] ?? []),
                    })}
              </AppText>
              {question.explanation ? (
                <View className="mt-1">
                  <RichTextView text={question.explanation} size={14} className="text-ink" />
                </View>
              ) : null}
            </View>
          ) : null}
        </View>
      </ScrollView>
      <View className="border-t border-line bg-bg px-5 pb-2 pt-3">
        <View className="flex-row" style={{ ...COLUMN, gap: 10 }}>
          <Button
            label={t('fiqh.exercise.raceFinish')}
            variant="secondary"
            size="lg"
            onPress={onFinish}
          />
          <View className="flex-1">
            <Button
              label={
                last
                  ? t('fiqh.exercise.raceSeeResult')
                  : t('fiqh.exercise.raceNext', { team: nextTeam })
              }
              size="lg"
              disabled={!answered}
              onPress={() => onChange(nextTurn(state))}
              block
            />
          </View>
        </View>
      </View>
    </View>
  );
}

function End({
  chapter,
  state,
  onAgain,
}: {
  chapter: FiqhChapter;
  state: Competition;
  onAgain: () => void;
}) {
  const { t } = useTranslation();
  const top = winners(state.points);
  const winner = top.length === 1 ? top[0] : undefined;
  const leave = () => {
    if (router.canGoBack()) router.back();
    else router.dismissTo({ pathname: '/fiqh/[chapter]/exercises', params: { chapter } });
  };
  return (
    <ScrollView
      className="flex-1"
      contentContainerStyle={{ paddingHorizontal: 20, paddingTop: 18, paddingBottom: 28 }}
    >
      <View style={COLUMN}>
        <AppText weight="semibold" size={22} className="text-ink" accessibilityRole="header">
          {deviceEmoji(t('fiqh.exercise.raceOver'))}
        </AppText>
        <AppText weight="bold" size={26} className="mt-2 text-primary">
          {winner === undefined
            ? t('fiqh.exercise.tie')
            : t('fiqh.exercise.winner', { team: t('fiqh.exercise.teamN', { n: winner + 1 }) })}
        </AppText>
        <View className="mt-4">
          <Scoreboard state={state} showTurn={false} />
        </View>
        <View className="mt-5 gap-2.5">
          <Button
            label={t('fiqh.exercise.tfPlayAgain')}
            size="lg"
            icon="refresh"
            onPress={onAgain}
            block
          />
          <Button
            label={t('fiqh.exercise.backToExercises')}
            variant="secondary"
            size="lg"
            onPress={leave}
            block
          />
        </View>
      </View>
    </ScrollView>
  );
}

/**
 * The class competition (Q-Musobaqa.dc.html, the client's "Sınıf İçi Yarış"): 2–4 teams take turns on
 * one device; a right answer gives the team on turn a point. Nothing is saved: it is a class game, not
 * the user's own result.
 */
export function CompetitionExercise({ chapter }: { chapter: FiqhChapter }) {
  const [game, setGame] = useState<Competition | null>(null);
  const [finished, setFinished] = useState(false);
  if (game === null) return <Setup chapter={chapter} onStart={setGame} />;
  if (finished || isOver(game))
    return (
      <End
        chapter={chapter}
        state={game}
        onAgain={() => {
          setGame(null);
          setFinished(false);
        }}
      />
    );
  return <Play state={game} onChange={setGame} onFinish={() => setFinished(true)} />;
}
