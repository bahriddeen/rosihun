import { Platform } from 'react-native';

import { fixedQuestions, testCategories } from '@/features/fiqh/questions';
import { plainText } from '@/features/fiqh/richText';
import { createRng } from '@/features/fiqh/rng';

import { fiqhPracticeQuestions } from '../fiqhSession';

afterEach(() => jest.restoreAllMocks());

const ZAKAT_KEYS = testCategories('zakat', 'uz').map((c) => c.key);

describe('fiqhPracticeQuestions', () => {
  test('Zakat, all seven topics, 20 questions: all different, some fixed "who receives" ones', () => {
    const questions = fiqhPracticeQuestions('zakat', ZAKAT_KEYS, 'uz', 20, createRng(11));
    expect(questions).toHaveLength(20);
    expect(new Set(questions.map((q) => plainText(q.text))).size).toBe(20);
    const fixedTexts = new Set(fixedQuestions('zakat', 'uz').map((q) => plainText(q.text)));
    const kimler = questions.filter((q) => q.topic.id === 'kimler');
    expect(kimler.length).toBeGreaterThan(0);
    for (const q of kimler) expect(fixedTexts.has(plainText(q.text))).toBe(true);
    for (const q of questions) {
      expect(q.source).toBe('fiqh');
      expect(q.options).toHaveLength(4);
      expect(q.answer).toBeGreaterThanOrEqual(0);
      expect(q.answer).toBeLessThan(4);
      expect(q.explanation).not.toBeNull();
      expect(q.passage).toBeNull();
    }
    expect(new Set(questions.map((q) => q.id)).size).toBe(20);
  });

  test('every topic in turn: each chosen topic appears, no other', () => {
    const questions = fiqhPracticeQuestions('zakat', ['deve', 'kimler'], 'tr', 10, createRng(2));
    expect(new Set(questions.map((q) => q.topic.id))).toEqual(new Set(['deve', 'kimler']));
    expect(questions.find((q) => q.topic.id === 'deve')?.topic).toEqual({
      id: 'deve',
      label: 'Deve',
      icon: '🐪',
    });
  });

  test('on Android 7 topic icons the phone cannot draw get look-alikes (🪙 → 💰, 🤲 → 🙏)', () => {
    jest.replaceProperty(Platform, 'OS', 'android');
    jest.spyOn(Platform, 'Version', 'get').mockReturnValue(24);
    const icons = new Set(
      fiqhPracticeQuestions('zakat', ZAKAT_KEYS, 'uz', 40, createRng(5)).map((q) => q.topic.icon),
    );
    expect(icons.has('🪙')).toBe(false);
    expect(icons.has('🤲')).toBe(false);
    expect(icons.has('💰')).toBe(true);
  });

  test('the same seed gives the same test, without unseeded randomness', () => {
    const spy = jest.spyOn(Math, 'random');
    const a = fiqhPracticeQuestions('fasting', ['niyet', 'bozan'], 'ar', 10, createRng(5));
    const b = fiqhPracticeQuestions('fasting', ['niyet', 'bozan'], 'ar', 10, createRng(5));
    expect(b).toEqual(a);
    expect(spy).not.toHaveBeenCalled();
    spy.mockRestore();
  });

  test('the right option (first from the engine) is moved to `answer`', () => {
    // A fixed-only topic: its questions are the engine's own list, where option 0 is right.
    const fixed = fixedQuestions('zakat', 'uz');
    const questions = fiqhPracticeQuestions('zakat', ['kimler'], 'uz', 3, createRng(9));
    for (const q of questions) {
      const source = fixed.find((f) => plainText(f.text) === plainText(q.text));
      expect(plainText(q.options[q.answer] ?? [])).toBe(plainText(source?.options[0] ?? []));
    }
  });
});
