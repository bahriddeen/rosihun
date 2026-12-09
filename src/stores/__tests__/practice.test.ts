import type { PracticeQuestion } from '@/features/practice/practice';
import { createRng } from '@/features/fiqh/rng';

import { remainingMs, usePractice } from '../practice';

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
    expect(session()?.review).toBe(false);
    usePractice.getState().reviewMistakes();
    expect(session()?.questions.map((q) => q.id)).toEqual(['q2', 'q3']);
    expect(session()).toMatchObject({
      index: 0,
      answers: [null, null],
      finishedAt: null,
      review: true,
    });
  });

  test('a fiqh session builds its questions from the chapter', () => {
    usePractice.getState().startFiqh('zakat', ['deve', 'kimler'], 10, 'uz', createRng(4));
    expect(session()).toMatchObject({ kind: 'fiqh', chapter: 'zakat', index: 0 });
    expect(session()?.questions).toHaveLength(10);
  });

  test('a new session has its own id, practice mode, its topics and no time limit', () => {
    usePractice.getState().startQuduri([asked('q1'), asked('q2')]);
    const first = session();
    expect(first).toMatchObject({
      mode: 'practice',
      topicIds: ['k01'],
      timeLimitMs: null,
      flags: [false, false],
      timedOut: false,
      savedAttemptId: null,
    });
    usePractice.getState().startQuduri([asked('q1')]);
    expect(session()?.id).toEqual(expect.any(String));
    expect(session()?.id).not.toBe(first?.id);
  });

  test('an exam replaces the choice; practice keeps the first one', () => {
    usePractice.getState().startQuduri([asked('q1')], {
      mode: 'exam',
      topicIds: ['k01'],
      timeLimitMs: null,
    });
    usePractice.getState().answer(1);
    usePractice.getState().answer(2);
    expect(session()?.answers[0]).toBe(2);
    usePractice.getState().startQuduri([asked('q1')]);
    usePractice.getState().answer(1);
    usePractice.getState().answer(2);
    expect(session()?.answers[0]).toBe(1);
  });

  test('an exam can go to any question; practice cannot', () => {
    const six = ['q1', 'q2', 'q3', 'q4', 'q5', 'q6'].map((id) => asked(id));
    usePractice.getState().startQuduri(six, { mode: 'exam', topicIds: [], timeLimitMs: null });
    usePractice.getState().goTo(5);
    expect(session()?.index).toBe(5);
    usePractice.getState().goTo(9);
    expect(session()?.index).toBe(5);
    usePractice.getState().startQuduri(six);
    usePractice.getState().goTo(5);
    expect(session()?.index).toBe(0);
  });

  test('a flag goes on and off', () => {
    usePractice.getState().startQuduri([asked('q1'), asked('q2')], {
      mode: 'exam',
      topicIds: [],
      timeLimitMs: null,
    });
    usePractice.getState().toggleFlag();
    expect(session()?.flags).toEqual([true, false]);
    usePractice.getState().toggleFlag();
    expect(session()?.flags).toEqual([false, false]);
  });

  test('an exam whose time ran out finishes on the next tick as timed out', () => {
    usePractice.getState().startQuduri([asked('q1'), asked('q2')], {
      mode: 'exam',
      topicIds: [],
      timeLimitMs: 600_000,
    });
    const startedAt = session()?.startedAt ?? 0;
    expect(remainingMs(session()!, startedAt + 1000)).toBe(599_000);
    usePractice.getState().answer(0);
    usePractice.getState().tick(startedAt + 599_999);
    expect(session()?.finishedAt).toBeNull();
    usePractice.getState().tick(startedAt + 650_000);
    expect(session()).toMatchObject({ finishedAt: startedAt + 600_000, timedOut: true });
    expect(session()?.answers).toEqual([0, null]);
    expect(remainingMs(session()!, startedAt + 700_000)).toBe(0);
  });

  test('without a time limit the clock never finishes the test', () => {
    usePractice.getState().startQuduri([asked('q1')], {
      mode: 'exam',
      topicIds: [],
      timeLimitMs: null,
    });
    usePractice.getState().tick(Date.now() + 10 * 3_600_000);
    expect(session()?.finishedAt).toBeNull();
    expect(remainingMs(session()!, Date.now())).toBeNull();
  });

  test('a tick that changes nothing keeps the same session, so screens do not redraw', () => {
    usePractice.getState().startQuduri([asked('a'), asked('b')], {
      mode: 'exam',
      topicIds: ['quduri-k01'],
      timeLimitMs: null,
    });
    const before = usePractice.getState().session;
    usePractice.getState().tick();
    usePractice.getState().goTo(0);
    expect(usePractice.getState().session).toBe(before);
  });

  test('reviewing the mistakes of an exam is a practice session', () => {
    usePractice.getState().startQuduri([asked('q1'), asked('q2')], {
      mode: 'exam',
      topicIds: ['k01'],
      timeLimitMs: 600_000,
    });
    usePractice.getState().finish();
    usePractice.getState().reviewMistakes();
    expect(session()).toMatchObject({ mode: 'practice', timeLimitMs: null, topicIds: ['k01'] });
  });

  test('a saved session remembers its attempt', () => {
    usePractice.getState().startQuduri([asked('q1')]);
    usePractice.getState().finish();
    usePractice.getState().markSaved('another-session');
    expect(session()?.savedAttemptId).toBeNull();
    const id = session()?.id ?? '';
    usePractice.getState().markSaved(id);
    expect(session()?.savedAttemptId).toBe(id);
  });

  test('a fiqh session keeps its chosen topics', () => {
    usePractice.getState().startFiqh('zakat', ['deve', 'kimler'], 5, 'uz', createRng(4));
    expect(session()?.topicIds).toEqual(['deve', 'kimler']);
  });
});
