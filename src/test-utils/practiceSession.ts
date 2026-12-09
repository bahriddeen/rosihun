import type { PracticeSession } from '@/stores/practice';

/** A test session for screen tests: practice mode, nothing answered, with whatever `fields` change. */
export function practiceSession(
  fields: Partial<PracticeSession> & Pick<PracticeSession, 'questions'>,
): PracticeSession {
  const { questions } = fields;
  return {
    id: 'session-1',
    kind: 'quduri',
    chapter: null,
    mode: 'practice',
    topicIds: [...new Set(questions.map((q) => q.topic.id))],
    answers: questions.map(() => null),
    flags: questions.map(() => false),
    index: 0,
    timeLimitMs: null,
    startedAt: 1_000,
    finishedAt: null,
    timedOut: false,
    savedAttemptId: null,
    review: false,
    ...fields,
  };
}
