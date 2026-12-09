import { listQuestions } from '@/content/queries';
import type { Question } from '@/content/schema/tests';
import { usePractice } from '@/stores/practice';
import { fixtureContentDb } from '@/test-utils/fixtureDb';

import { pickMistakes, startMistakes } from '../startMistakes';

const question = (id: string, volume: 1 | 2 | 3 | 4): Question =>
  ({ id, volume, topicId: `t${volume}` }) as unknown as Question;

describe('pickMistakes', () => {
  const pool = [question('a', 1), question('b', 2), question('c', 1), question('d', 1)];

  test('keeps the newest mistakes first and leaves out locked volumes', () => {
    const open = (volume: number) => volume === 1;
    expect(pickMistakes(['d', 'b', 'a', 'c'], pool, open).map((q) => q.id)).toEqual([
      'd',
      'a',
      'c',
    ]);
  });

  test('at most 20; questions gone from the content are skipped', () => {
    const many = Array.from({ length: 30 }, (_, i) => question(`q${i}`, 1));
    const ids = ['gone', ...many.map((q) => q.id)];
    const picked = pickMistakes(ids, many, () => true);
    expect(picked).toHaveLength(20);
    expect(picked[0]?.id).toBe('q0');
  });
});

describe('startMistakes', () => {
  test('starts a practice test marked as a mistakes review', async () => {
    const db = fixtureContentDb();
    const questions = await listQuestions(db);
    expect(await startMistakes(db, questions, 'uz')).toBeGreaterThan(0);
    expect(usePractice.getState().session).toMatchObject({
      mode: 'practice',
      timeLimitMs: null,
      review: true,
    });
  });
});
