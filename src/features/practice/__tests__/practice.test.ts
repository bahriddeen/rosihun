import type { Question, Topic } from '@/content/schema/tests';
import { plainText } from '@/features/fiqh/richText';
import { createRng } from '@/features/fiqh/rng';

import {
  answerRecords,
  formatDuration,
  type PracticeQuestion,
  quduriPracticeQuestions,
  scorePractice,
  shuffleOptions,
} from '../practice';

const LINK = { chapterId: 'quduri-k01-1', paragraphIds: ['quduri-k01-p0003'] };

function question(n: number, topicId: string, over: Partial<Question> = {}): Question {
  return {
    id: `qd-${String(n).padStart(4, '0')}`,
    volume: 1,
    number: n,
    topicId,
    sectionId: null,
    text: { uz: `Savol ${n}`, tr: `Soru ${n}`, ar: `سؤال ${n}` },
    options: {
      uz: [`A${n}`, `B${n}`, `C${n}`, `D${n}`],
      tr: [`a${n}`, `b${n}`, `c${n}`, `d${n}`],
      ar: [`أ${n}`, `ب${n}`, `ج${n}`, `د${n}`],
    },
    answer: 1,
    shuffle: true,
    passage: { text: 'نَصٌّ', link: LINK },
    commentary: { text: 'شَرْحٌ', link: null },
    ...over,
  };
}

const topic = (id: string, order: number): Topic => ({
  id,
  order,
  volume: 1,
  titles: { uz: `Mavzu ${order}`, tr: `Konu ${order}`, ar: `موضوع ${order}` },
  sections: [],
  questionCount: 10,
});

const TOPICS = [topic('quduri-k01', 1), topic('quduri-k02', 2)];
const POOL = Array.from({ length: 30 }, (_, i) =>
  question(i + 1, i % 2 === 0 ? 'quduri-k01' : 'quduri-k02'),
);

describe('quduriPracticeQuestions', () => {
  test('the same seed gives the same questions in the same order', () => {
    const a = quduriPracticeQuestions(POOL, TOPICS, 'uz', 10, createRng(7));
    const b = quduriPracticeQuestions(POOL, TOPICS, 'uz', 10, createRng(7));
    expect(b).toEqual(a);
    const other = quduriPracticeQuestions(POOL, TOPICS, 'uz', 10, createRng(8));
    expect(other.map((q) => q.id)).not.toEqual(a.map((q) => q.id));
  });

  test('picks without repeats, and the whole pool when asked for more', () => {
    const ten = quduriPracticeQuestions(POOL, TOPICS, 'uz', 10, createRng(1));
    expect(ten).toHaveLength(10);
    expect(new Set(ten.map((q) => q.id)).size).toBe(10);
    const all = quduriPracticeQuestions(POOL.slice(0, 4), TOPICS, 'uz', 50, createRng(1));
    expect(all.map((q) => q.id).sort()).toEqual(POOL.slice(0, 4).map((q) => q.id));
  });

  test('the answer points at the right text after the options are shuffled', () => {
    const picked = quduriPracticeQuestions(POOL, TOPICS, 'tr', 30, createRng(3));
    let moved = 0;
    for (const q of picked) {
      const source = POOL.find((s) => s.id === q.id)!;
      expect(plainText(q.options[q.answer] ?? [])).toBe(source.options.tr[source.answer]);
      if (q.answer !== source.answer) moved++;
    }
    expect(moved).toBeGreaterThan(0);
  });

  test('keeps order when shuffle is false', () => {
    const fixed = question(1, 'quduri-k01', { shuffle: false, answer: 3 });
    for (let seed = 1; seed <= 10; seed++) {
      const [q] = quduriPracticeQuestions([fixed], TOPICS, 'uz', 1, createRng(seed));
      expect(q?.options.map(plainText)).toEqual(['A1', 'B1', 'C1', 'D1']);
      expect(q?.answer).toBe(3);
    }
  });

  test('text in the chosen language, the topic name, and the passage with its commentary', () => {
    const [q] = quduriPracticeQuestions([POOL[1]!], TOPICS, 'ar', 1, createRng(1));
    expect(q).toMatchObject({
      id: 'qd-0002',
      source: 'quduri',
      topic: { id: 'quduri-k02', label: 'موضوع 2', icon: null },
      text: [{ text: 'سؤال 2' }],
      explanation: null,
      passage: { text: 'نَصٌّ', link: LINK },
      commentary: { text: 'شَرْحٌ', link: null },
    });
  });
});

describe('shuffleOptions', () => {
  test('moves the right option with the shuffle', () => {
    const options = ['right', 'w1', 'w2', 'w3'];
    const answers = new Set<number>();
    for (let seed = 1; seed <= 20; seed++) {
      const result = shuffleOptions(options, 0, createRng(seed));
      expect(result.options[result.answer]).toBe('right');
      expect([...result.options].sort()).toEqual([...options].sort());
      answers.add(result.answer);
    }
    expect(answers.size).toBeGreaterThan(1);
  });
});

describe('scorePractice', () => {
  const asked = (id: string, topicId: string, label: string): PracticeQuestion => ({
    id,
    source: 'quduri',
    topic: { id: topicId, label, icon: null },
    text: [{ text: id }],
    options: [[{ text: 'a' }], [{ text: 'b' }], [{ text: 'c' }], [{ text: 'd' }]],
    answer: 0,
    explanation: null,
    passage: null,
    commentary: null,
  });
  const questions = [
    asked('q1', 'k01', 'Tahorat'),
    asked('q2', 'k01', 'Tahorat'),
    asked('q3', 'k01', 'Tahorat'),
    asked('q4', 'k02', 'Namoz'),
    asked('q5', 'k02', 'Namoz'),
  ];

  test('answer records: right, wrong, and unanswered as skipped', () => {
    const fiqh = { ...asked('zakat:nisab:0', 'nisab', 'Nisob'), source: 'fiqh' as const };
    expect(answerRecords([...questions.slice(0, 3), fiqh], [0, 2, null, 0])).toEqual([
      { questionId: 'q1', topicId: 'k01', source: 'quduri', outcome: 'correct' },
      { questionId: 'q2', topicId: 'k01', source: 'quduri', outcome: 'wrong' },
      { questionId: 'q3', topicId: 'k01', source: 'quduri', outcome: 'skipped' },
      { questionId: 'zakat:nisab:0', topicId: 'nisab', source: 'fiqh', outcome: 'correct' },
    ]);
  });

  test('3 right, 1 wrong, 1 skipped → 60 %, and the weak topic is flagged', () => {
    const score = scorePractice(questions, [0, 0, 0, 2, null]);
    expect(score).toMatchObject({ correct: 3, wrong: 1, skipped: 1, total: 5, percent: 60 });
    expect(score.byTopic).toEqual([
      { id: 'k01', label: 'Tahorat', icon: null, correct: 3, total: 3, percent: 100, weak: false },
      { id: 'k02', label: 'Namoz', icon: null, correct: 0, total: 2, percent: 0, weak: true },
    ]);
  });

  test('rounds the percentage, counts unanswered as skipped, and copes with no questions', () => {
    expect(scorePractice(questions.slice(0, 3), [0, 0, 1]).percent).toBe(67);
    expect(scorePractice(questions.slice(0, 2), []).skipped).toBe(2);
    expect(scorePractice([], [])).toMatchObject({ total: 0, percent: 0, byTopic: [] });
  });

  test('a topic at exactly 70 % is not weak', () => {
    const ten = Array.from({ length: 10 }, (_, i) => asked(`q${i}`, 'k01', 'Tahorat'));
    const answers = ten.map((_, i) => (i < 7 ? 0 : 1));
    expect(scorePractice(ten, answers).byTopic[0]?.weak).toBe(false);
  });
});

describe('formatDuration', () => {
  test('minutes and seconds, hours when needed, never negative', () => {
    expect(formatDuration((9 * 60 + 24) * 1000)).toBe('9:24');
    expect(formatDuration(5_400)).toBe('0:05');
    expect(formatDuration((62 * 60 + 3) * 1000)).toBe('1:02:03');
    expect(formatDuration(-10)).toBe('0:00');
  });
});
