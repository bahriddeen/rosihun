import type { Topic } from '@/content/schema/tests';

import {
  availableQuestions,
  canStart,
  clearTopics,
  initialBuilderState,
  selectAllTopics,
  startCount,
  toggleTopic,
  toggleVolume,
  volumeLessonRange,
} from '../builder';

const topic = (n: number, volume: 1 | 2 | 3 | 4, questionCount: number): Topic => ({
  id: `quduri-k${String(n).padStart(2, '0')}`,
  order: n,
  volume,
  titles: { uz: `Mavzu ${n}`, tr: `Konu ${n}`, ar: `موضوع ${n}` },
  sections: [],
  questionCount,
});
const TOPICS = [topic(1, 1, 5), topic(2, 1, 7), topic(3, 2, 12), topic(4, 2, 30)];

describe('initialBuilderState', () => {
  test('starts with the free volume, no topic, 10 questions', () => {
    expect(initialBuilderState({}, TOPICS)).toEqual({
      volumes: [1],
      topicIds: [],
      count: 10,
      onlyUnsolved: false,
    });
  });

  test('?topic=<id> preselects its volume and the topic', () => {
    expect(initialBuilderState({ topic: 'quduri-k03' }, TOPICS)).toMatchObject({
      volumes: [2],
      topicIds: ['quduri-k03'],
    });
  });

  test('?volume=<n> preselects that volume', () => {
    expect(initialBuilderState({ volume: '2' }, TOPICS).volumes).toEqual([2]);
  });

  test('a locked volume or an unknown topic is ignored', () => {
    const open = (volume: number) => volume === 1;
    expect(initialBuilderState({ topic: 'quduri-k03' }, TOPICS, open)).toMatchObject({
      volumes: [1],
      topicIds: [],
    });
    expect(initialBuilderState({ volume: '3' }, TOPICS, open).volumes).toEqual([1]);
    expect(initialBuilderState({ topic: 'nope', volume: 'x' }, TOPICS).volumes).toEqual([1]);
  });
});

describe('choosing', () => {
  const start = initialBuilderState({}, TOPICS);

  test('a topic toggles on and off, and adds its volume', () => {
    const on = toggleTopic(start, 'quduri-k03', TOPICS);
    expect(on).toMatchObject({ volumes: [1, 2], topicIds: ['quduri-k03'] });
    expect(toggleTopic(on, 'quduri-k03', TOPICS).topicIds).toEqual([]);
  });

  test('removing a volume removes its topics', () => {
    const state = selectAllTopics(toggleVolume(start, 2, TOPICS), 2, TOPICS);
    expect(state.topicIds).toEqual(['quduri-k03', 'quduri-k04']);
    expect(toggleVolume(state, 2, TOPICS)).toMatchObject({ volumes: [1], topicIds: [] });
  });

  test('select all / clear work per volume', () => {
    const both = selectAllTopics(
      selectAllTopics(toggleVolume(start, 2, TOPICS), 1, TOPICS),
      2,
      TOPICS,
    );
    expect(clearTopics(both, 1, TOPICS).topicIds).toEqual(['quduri-k03', 'quduri-k04']);
  });
});

describe('counts', () => {
  const state = {
    volumes: [1],
    topicIds: ['quduri-k01', 'quduri-k02'],
    count: 20 as const,
    onlyUnsolved: false,
  };

  test('available questions are those of the chosen topics', () => {
    expect(availableQuestions(state, TOPICS)).toBe(12);
    expect(availableQuestions({ ...state, onlyUnsolved: true }, TOPICS)).toBe(12);
  });

  test('20 asked of 12 available starts 12; "all" starts every available question', () => {
    expect(startCount(state, TOPICS)).toBe(12);
    expect(startCount({ ...state, count: 10 }, TOPICS)).toBe(10);
    expect(startCount({ ...state, count: 'all' }, TOPICS)).toBe(12);
  });

  test('no topic: cannot start', () => {
    expect(canStart({ ...state, topicIds: [] })).toBe(false);
    expect(canStart(state)).toBe(true);
  });

  test('a volume covers lessons from its first to its last topic', () => {
    expect(volumeLessonRange(TOPICS, 2)).toEqual({ from: 3, to: 4 });
    expect(volumeLessonRange(TOPICS, 4)).toBeNull();
  });
});
