import * as Linking from 'expo-linking';

import { i18n, initI18n } from '@/lib/i18n';
import type { PracticeQuestion } from '@/features/practice/practice';

import { mailtoReport, openReport, reportText, type ReportContext } from '../reportProblem';

const question: PracticeQuestion = {
  id: 'qd-0757',
  source: 'quduri',
  topic: { id: 'quduri-k05', label: 'Zakot kitobi', icon: null },
  text: [{ text: 'Nisob qança?' }],
  options: [
    [{ text: '200 dirham' }],
    [{ text: '100 dirham' }],
    [{ text: '20 dinor' }],
    [{ text: 'Yöq' }],
  ],
  answer: 0,
  explanation: null,
  passage: null,
  commentary: null,
};

const context = (over: Partial<ReportContext> = {}): ReportContext => ({
  chosen: 2,
  hideAnswer: false,
  details: { volume: 2, number: 57 },
  chapterName: null,
  appVersion: '0.1.0',
  platform: 'android',
  ...over,
});

beforeAll(() => {
  if (!i18n.isInitialized) initI18n('uz');
});

describe('reportText', () => {
  test('a Quduri question: its ID, where it is, the lettered options, the right and the chosen one', () => {
    const { subject, body } = reportText(question, context(), i18n.getFixedT('uz'));
    expect(subject).toContain('qd-0757');
    expect(body).toContain('qd-0757');
    expect(body).toContain('2-jild, 57-savol');
    expect(body).toContain('Zakot kitobi');
    expect(body).toContain('Nisob qança?');
    for (const line of ['A) 200 dirham', 'B) 100 dirham', 'C) 20 dinor', 'D) Yöq']) {
      expect(body).toContain(line);
    }
    expect(body).toContain('Töğri javob: A');
    expect(body).toContain('Sizning javobingiz: C');
    expect(body).toContain('Rosihun 0.1.0 (android)');
    expect(body.trimEnd().endsWith('Xabaringiz:')).toBe(true);
  });

  test('not answered, and Arabic labels in the Arabic UI', () => {
    const { body } = reportText(question, context({ chosen: null }), i18n.getFixedT('ar'));
    expect(body).toContain('أ) 200 dirham');
    expect(body).toContain('إجابتك: لم تُجب');
  });

  test('a fiqh question names the chapter and the topic', () => {
    const fiqh = { ...question, id: 'zakat:deve:3', source: 'fiqh' as const };
    const { body } = reportText(
      fiqh,
      context({ details: null, chapterName: 'Zakot bobi' }),
      i18n.getFixedT('uz'),
    );
    expect(body).toContain('Bob: Zakot bobi');
    expect(body).not.toContain('-jild');
  });

  test('an exam in progress does not reveal the right answer', () => {
    const { body } = reportText(question, context({ hideAnswer: true }), i18n.getFixedT('uz'));
    expect(body).toContain('Töğri javob: (imtihon: körsatilmaydi)');
    expect(body).not.toContain('Töğri javob: A');
  });
});

describe('the e-mail', () => {
  test('the mailto address encodes &, # and Arabic', () => {
    const url = mailtoReport('ustoz@madrasa.uz', { subject: 'A & B #1', body: 'أ) نص' });
    expect(url.startsWith('mailto:ustoz@madrasa.uz?subject=')).toBe(true);
    expect(url).toContain('A%20%26%20B%20%231');
    expect(url).toContain(encodeURIComponent('أ) نص'));
    expect(url).not.toContain('#');
  });

  test('opens the mail app when it can, else says to show the text instead', async () => {
    const can = jest.spyOn(Linking, 'canOpenURL').mockResolvedValue(true);
    const open = jest.spyOn(Linking, 'openURL').mockResolvedValue(true);
    expect(await openReport('a@b.uz', { subject: 's', body: 'b' })).toBe('opened');
    expect(open).toHaveBeenCalledWith('mailto:a@b.uz?subject=s&body=b');
    can.mockResolvedValue(false);
    expect(await openReport('a@b.uz', { subject: 's', body: 'b' })).toBe('fallback');
    expect(await openReport(null, { subject: 's', body: 'b' })).toBe('fallback');
  });
});
