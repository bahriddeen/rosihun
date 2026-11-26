import { mapRow, TR_HEADERS } from '../fiqhRows';

const where = 'zakat sheet "Sorular" row 2';

describe('mapRow — question', () => {
  const row = {
    tr: [
      '1',
      'Kimlere verilir',
      'Fakîr kimdir?',
      'Yolcu',
      'Borçlu',
      'Az malı olan',
      'Hiçbir şeyi olmayan',
      'C',
      'Fakîr az malı olandır.',
    ],
    uz: [
      '1',
      'Kimlarga beriladi',
      'Faqir kim?',
      'Yoʻlovchi',
      'Qarzdor',
      'Oz moli bor',
      'Hech narsasi yoʻq',
      'C',
      'Faqir – oz moli bor kishi.',
    ],
    ar: [
      '1',
      'مصارف الزكاة',
      'من هو الفقير؟',
      'المنقطع',
      'المدين',
      'من له أدنى شيء',
      'من لا شيء له',
      'ج',
      'الفقير من له أدنى شيء.',
    ],
  };

  it('maps the columns into one record with all three languages', () => {
    expect(mapRow('question', row, where)).toEqual({
      number: 1,
      topic: { uz: 'Kimlarga beriladi', tr: 'Kimlere verilir', ar: 'مصارف الزكاة' },
      text: { uz: 'Faqir kim?', tr: 'Fakîr kimdir?', ar: 'من هو الفقير؟' },
      options: {
        uz: ['Yoʻlovchi', 'Qarzdor', 'Oz moli bor', 'Hech narsasi yoʻq'],
        tr: ['Yolcu', 'Borçlu', 'Az malı olan', 'Hiçbir şeyi olmayan'],
        ar: ['المنقطع', 'المدين', 'من له أدنى شيء', 'من لا شيء له'],
      },
      answer: 2,
      explanation: {
        uz: 'Faqir – oz moli bor kishi.',
        tr: 'Fakîr az malı olandır.',
        ar: 'الفقير من له أدنى شيء.',
      },
    });
  });

  it('throws when the answer differs between languages, naming the sheet and row', () => {
    expect(() =>
      mapRow('question', { ...row, ar: [...row.ar.slice(0, 7), 'ب', row.ar[8] ?? ''] }, where),
    ).toThrow(/zakat sheet "Sorular" row 2: .*answer/);
  });

  it('throws when the numbers differ between languages', () => {
    expect(() => mapRow('question', { ...row, uz: ['2', ...row.uz.slice(1)] }, where)).toThrow(
      /row 2: .*number/,
    );
  });

  it('throws when a text cell is empty in one language', () => {
    expect(() =>
      mapRow('question', { ...row, tr: [...row.tr.slice(0, 3), '', ...row.tr.slice(4)] }, where),
    ).toThrow(/row 2: column 4 is empty in tr/);
  });
});

describe('mapRow — true/false', () => {
  const row = {
    tr: ['2', 'İnek', '96 ineğin zekâtı?', '3 Tebî + 1 Müsinne', 'Yanlış', '3 Tebî', 'Açıklama'],
    uz: [
      '2',
      'Sigir',
      '96 sigirning zakoti?',
      '3 tabiʼ + 1 musinna',
      'Noto‘g‘ri',
      '3 tabiʼ',
      'Izoh',
    ],
    ar: ['2', 'البقر', 'زكاة ٩٦ بقرة؟', 'ثلاثة أتبعة ومسنة', 'خطأ', 'ثلاثة أتبعة', 'الشرح'],
  };

  it('reads the true/false words of each language', () => {
    expect(mapRow('truefalse', row, where)).toMatchObject({ number: 2, isTrue: false });
    const yes = { tr: [...row.tr], uz: [...row.uz], ar: [...row.ar] };
    yes.tr[4] = 'Doğru';
    yes.uz[4] = 'To‘g‘ri';
    yes.ar[4] = 'صح';
    expect(mapRow('truefalse', yes, where)).toMatchObject({ isTrue: true });
  });

  it('throws when the languages disagree on true/false', () => {
    const mixed = { ...row, ar: [...row.ar.slice(0, 4), 'صح', ...row.ar.slice(5)] };
    expect(() => mapRow('truefalse', mixed, where)).toThrow(/true\/false/);
  });
});

describe('mapRow — matching, sorting, problem, flashcard', () => {
  const three = (a: string[], b: string[], c: string[]) => ({ tr: a, uz: b, ar: c });

  it('maps a matching pair', () => {
    expect(
      mapRow(
        'matching',
        three(
          ['Yaşlar', 'Bint-i Mahâd', '1 yaşlı'],
          ['Yoshlar', 'Bint maxoz', '1 yoshli'],
          ['الأسنان', 'بنت مخاض', 'ما أتمّت سنة'],
        ),
        where,
      ),
    ).toEqual({
      set: { uz: 'Yoshlar', tr: 'Yaşlar', ar: 'الأسنان' },
      left: { uz: 'Bint maxoz', tr: 'Bint-i Mahâd', ar: 'بنت مخاض' },
      right: { uz: '1 yoshli', tr: '1 yaşlı', ar: 'ما أتمّت سنة' },
    });
  });

  it('maps a sorting item', () => {
    expect(
      mapRow(
        'sorting',
        three(
          ['Verilir mi?', 'Fakîr', 'Verilir'],
          ['Beriladimi?', 'Faqir', 'Beriladi'],
          ['تُدفع؟', 'الفقير', 'تُدفع'],
        ),
        where,
      ),
    ).toEqual({
      set: { uz: 'Beriladimi?', tr: 'Verilir mi?', ar: 'تُدفع؟' },
      item: { uz: 'Faqir', tr: 'Fakîr', ar: 'الفقير' },
      group: { uz: 'Beriladi', tr: 'Verilir', ar: 'تُدفع' },
    });
  });

  it('maps a problem and keeps the money in TL', () => {
    const problem = mapRow(
      'problem',
      three(
        ['5', 'Nakit', '10.000 TL zekâtı?', '250 TL', 'Kırkta bir.'],
        ['5', 'Naqd', '10 000 TL zakoti?', '250 TL', 'Qirqdan bir.'],
        ['٥', 'النقد', 'زكاة ١٠٬٠٠٠ TL؟', '٢٥٠ TL', 'ربع العشر.'],
      ),
      where,
    );
    expect(problem).toMatchObject({
      number: 5,
      answer: { uz: '250 TL', tr: '250 TL', ar: '٢٥٠ TL' },
    });
  });

  it('maps a flashcard', () => {
    expect(
      mapRow(
        'flashcard',
        three(
          ['1', 'Konu', 'Ön', 'Arka', 'Not'],
          ['1', 'Mavzu', 'Old', 'Orqa', 'Izoh'],
          ['1', 'الموضوع', 'الوجه', 'الظهر', 'الشرح'],
        ),
        where,
      ),
    ).toEqual({
      number: 1,
      topic: { uz: 'Mavzu', tr: 'Konu', ar: 'الموضوع' },
      front: { uz: 'Old', tr: 'Ön', ar: 'الوجه' },
      back: { uz: 'Orqa', tr: 'Arka', ar: 'الظهر' },
      explanation: { uz: 'Izoh', tr: 'Not', ar: 'الشرح' },
    });
  });
});

describe('TR_HEADERS', () => {
  it('describes the Turkish header row of every sheet kind', () => {
    expect(TR_HEADERS.question).toEqual([
      'No',
      'Konu',
      'Soru',
      'A',
      'B',
      'C',
      'D',
      'Doğru',
      'Açıklama',
    ]);
    expect(TR_HEADERS.rulings).toHaveLength(5);
  });
});
