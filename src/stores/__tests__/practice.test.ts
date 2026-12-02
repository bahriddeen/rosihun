import type { PracticeQuestion } from '@/features/practice/practice';
import { createRng } from '@/features/fiqh/rng';

import { usePractice } from '../practice';

const asked = (id: string, answer = 0): PracticeQuestion => ({
  id,
  source: 'quduri',
  topic: { id: 'k01', label: 'Tahorat', icon: null },
  text: [{ text: id }],
  options: [[{ text: 'a' }], [{ text: 'b' }], [{ text: 'c' }], [{ text: 'd' }]],
  answer,
  explanation: null,
  passage: null,
  commentary: null,
});

const session = () => usePractice.getState().session;

beforeEach(() => usePractice.setState({ session: null }));

describe('usePractice', () => {
  test('a Quduri session: choose, next, skip, and the last step finishes it', () => {
    usePractice.getState().startQuduri([asked('q1'), asked('q2'), asked('q3')]);
    expect(session()).toMatchObject({ kind: 'quduri', chapter: null, index: 0, finishedAt: null });
    expect(session()?.answers).toEqual([null, null, null]);
    usePractice.getState().choose(2);
    usePractice.getState().choose(0); // the first choice stays: practice shows the answer at once
    expect(session()?.answers[0]).toBe(2);
    usePractice.getState().next();
    usePractice.getState().skip();
    expect(session()?.index).toBe(2);
    usePractice.getState().choose(0);
    usePractice.getState().next();
    expect(session()?.answers).toEqual([2, null, 0]);
    expect(session()?.finishedAt).toEqual(expect.any(Number));
  });

  test('reviewing mistakes starts a new session with the wrong and skipped questions', () => {
    usePractice.getState().startQuduri([asked('q1'), asked('q2'), asked('q3')]);
    usePractice.getState().choose(0);
    usePractice.getState().next();
    usePractice.getState().choose(3);
    usePractice.getState().next();
    usePractice.getState().skip();
    usePractice.getState().reviewMistakes();
    expect(session()?.questions.map((q) => q.id)).toEqual(['q2', 'q3']);
    expect(session()).toMatchObject({ index: 0, answers: [null, null], finishedAt: null });
  });

  test('a fiqh session builds its questions from the chapter', () => {
    usePractice.getState().startFiqh('zakat', ['deve', 'kimler'], 10, 'uz', createRng(4));
    expect(session()).toMatchObject({ kind: 'fiqh', chapter: 'zakat', index: 0 });
    expect(session()?.questions).toHaveLength(10);
  });
});
