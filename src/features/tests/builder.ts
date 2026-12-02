import type { Topic } from '@/content/schema/tests';

export type QuestionCount = 10 | 20 | 30 | 'all';
export const QUESTION_COUNTS: readonly QuestionCount[] = [10, 20, 30, 'all'];
export const VOLUMES = [1, 2, 3, 4] as const;

/** What the test builder has chosen: Quduri test volumes, their topics, how many questions. */
export type BuilderState = {
  volumes: number[];
  topicIds: string[];
  count: QuestionCount;
  /** Only questions not solved yet; changes nothing until answers are saved (Phase 4). */
  onlyUnsolved: boolean;
};

const sorted = (list: readonly number[]) => [...list].sort((a, b) => a - b);
const topicsOf = (topics: readonly Topic[], volume: number) =>
  topics.filter((t) => t.volume === volume);

/**
 * The builder as opened from a link: `?topic=<id>` (a lesson's question chip) selects that topic and its
 * volume, `?volume=<n>` (a book's Test button) that volume; otherwise volume 1. Locked volumes are ignored.
 */
export function initialBuilderState(
  params: { volume?: string; topic?: string },
  topics: readonly Topic[],
  open: (volume: number) => boolean = () => true,
): BuilderState {
  const base: BuilderState = { volumes: [1], topicIds: [], count: 10, onlyUnsolved: false };
  const topic = topics.find((t) => t.id === params.topic);
  if (topic && open(topic.volume))
    return { ...base, volumes: [topic.volume], topicIds: [topic.id] };
  const volume = Number(params.volume);
  if (VOLUMES.some((v) => v === volume) && open(volume)) return { ...base, volumes: [volume] };
  return base;
}

export function toggleVolume(
  state: BuilderState,
  volume: number,
  topics: readonly Topic[],
): BuilderState {
  if (!state.volumes.includes(volume))
    return { ...state, volumes: sorted([...state.volumes, volume]) };
  const removed = new Set(topicsOf(topics, volume).map((t) => t.id));
  return {
    ...state,
    volumes: state.volumes.filter((v) => v !== volume),
    topicIds: state.topicIds.filter((id) => !removed.has(id)),
  };
}

export function toggleTopic(
  state: BuilderState,
  topicId: string,
  topics: readonly Topic[],
): BuilderState {
  if (state.topicIds.includes(topicId))
    return { ...state, topicIds: state.topicIds.filter((id) => id !== topicId) };
  const topic = topics.find((t) => t.id === topicId);
  if (!topic) return state;
  return {
    ...state,
    volumes: state.volumes.includes(topic.volume)
      ? state.volumes
      : sorted([...state.volumes, topic.volume]),
    topicIds: orderTopics([...state.topicIds, topicId], topics),
  };
}

export function selectAllTopics(
  state: BuilderState,
  volume: number,
  topics: readonly Topic[],
): BuilderState {
  const ids = topicsOf(topics, volume).map((t) => t.id);
  return {
    ...state,
    volumes: state.volumes.includes(volume) ? state.volumes : sorted([...state.volumes, volume]),
    topicIds: orderTopics([...new Set([...state.topicIds, ...ids])], topics),
  };
}

export function clearTopics(
  state: BuilderState,
  volume: number,
  topics: readonly Topic[],
): BuilderState {
  const removed = new Set(topicsOf(topics, volume).map((t) => t.id));
  return { ...state, topicIds: state.topicIds.filter((id) => !removed.has(id)) };
}

/** Topic IDs in the book's order. */
function orderTopics(ids: readonly string[], topics: readonly Topic[]): string[] {
  const wanted = new Set(ids);
  return topics.filter((t) => wanted.has(t.id)).map((t) => t.id);
}

/** Questions in the chosen topics. "Only unsolved" will subtract the solved ones once answers are saved. */
export function availableQuestions(state: BuilderState, topics: readonly Topic[]): number {
  const chosen = new Set(state.topicIds);
  return topics.filter((t) => chosen.has(t.id)).reduce((sum, t) => sum + t.questionCount, 0);
}

/** How many questions Start gives: the chosen count, at most what is available ("all" = everything). */
export function startCount(state: BuilderState, topics: readonly Topic[]): number {
  const available = availableQuestions(state, topics);
  return state.count === 'all' ? available : Math.min(state.count, available);
}

export function canStart(state: BuilderState): boolean {
  return state.topicIds.length > 0;
}

/** The lessons (kitab numbers) a volume covers, from its topics' IDs (`quduri-k07` → 7). */
export function volumeLessonRange(
  topics: readonly Topic[],
  volume: number,
): { from: number; to: number } | null {
  const numbers = topicsOf(topics, volume)
    .map((t) => Number(/-k(\d+)$/.exec(t.id)?.[1]))
    .filter((n) => Number.isFinite(n));
  if (numbers.length === 0) return null;
  return { from: Math.min(...numbers), to: Math.max(...numbers) };
}
