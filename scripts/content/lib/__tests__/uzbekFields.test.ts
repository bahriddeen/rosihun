import { convertUzbekFields } from '../uzbekFields';

describe('convertUzbekFields', () => {
  const upper = (text: string) => text.toUpperCase();

  it('converts the uz text of every localized field, however deep, and nothing else', () => {
    const value = {
      id: 'zakat-question-001',
      text: { uz: 'savol', tr: 'soru', ar: 'سؤال' },
      options: { uz: ['a', 'b'], tr: ['a', 'b'], ar: ['أ', 'ب'] },
      nested: [{ title: { uz: 'x', tr: 'x', ar: 'x' } }],
      answer: 2,
    };
    expect(convertUzbekFields(value, upper)).toEqual({
      id: 'zakat-question-001',
      text: { uz: 'SAVOL', tr: 'soru', ar: 'سؤال' },
      options: { uz: ['A', 'B'], tr: ['a', 'b'], ar: ['أ', 'ب'] },
      nested: [{ title: { uz: 'X', tr: 'x', ar: 'x' } }],
      answer: 2,
    });
  });

  it('leaves objects that merely have a uz key alongside others alone', () => {
    const value = { uz: 'a', other: 'b' };
    expect(convertUzbekFields(value, upper)).toEqual({ uz: 'a', other: 'b' });
  });
});
