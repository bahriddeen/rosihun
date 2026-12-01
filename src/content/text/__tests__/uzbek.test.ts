import { findUzbekDoubts, toNewUzbek } from '../uzbek';

const convert = (text: string) => toNewUzbek(text).text;

describe('toNewUzbek', () => {
  it.each([
    ['boʻlgan', 'bölgan'],
    ["o'qish", 'öqiş'],
    ['o‘qish', 'öqiş'],
    ['o`qish', 'öqiş'],
    ['Shoʻba', 'Şöba'],
    ['SHAHAR', 'ŞAHAR'],
    ['Chorshanba', 'Çorşanba'],
    ['CHORSHANBA', 'ÇORŞANBA'],
    ['Mugʻira', 'Muğira'],
    ['Oʻzbek Gʻafur', 'Özbek Ğafur'],
    ['qancha', 'qança'],
  ])('converts %s → %s', (from, to) => {
    expect(convert(from)).toBe(to);
  });

  it('keeps "mash" (wiping, Arabic مسح) and its forms, where s and h are separate letters', () => {
    expect(convert('Boshga mash tortishda')).toBe('Boşga mash tortişda');
    expect(convert('Mash va Mashga')).toBe('Mash va Mashga');
    expect(convert('Mashkuk, mashaqqat, mashgʻul')).toBe('Maşkuk, maşaqqat, maşğul');
  });

  it('keeps "Mushaf" (a copy of the Quran, Arabic مصحف) and its forms, where s and h are separate letters', () => {
    expect(convert('Mushaf, Mushafni, Mushafda, mushaflarni')).toBe(
      'Mushaf, Mushafni, Mushafda, mushaflarni',
    );
    expect(convert('mushavvaka, mushoʼ')).toBe('muşavvaka, muşoʼ');
  });

  it('keeps the tutuq belgisi (U+02BC)', () => {
    expect(convert('Qurʼon')).toBe('Qurʼon');
    expect(convert('Isʼhoq')).toBe('Isʼhoq');
  });

  it('never changes web addresses, e-mails or handles', () => {
    expect(convert('Instagram: /irshodmadrasasi')).toBe('Instagram: /irshodmadrasasi');
    expect(convert('E-pochta: shahar.chi@gmail.com, sayt: www.irshod.uz')).toBe(
      'E-poçta: shahar.chi@gmail.com, sayt: www.irshod.uz',
    );
    expect(convert('https://irshod.uz/shart va @irshod_chat')).toBe(
      'https://irshod.uz/shart va @irshod_chat',
    );
    expect(convert('IRSHOD e-MADRASASI')).toBe('IRŞOD e-MADRASASI');
  });

  it('converts words joined by a slash, which are not addresses', () => {
    expect(convert('qo‘y/echkining')).toBe('qöy/eçkining');
    expect(convert('Chelak/charxpalak')).toBe('Çelak/çarxpalak');
    expect(convert('1/40 qismi')).toBe('1/40 qismi');
  });

  it('leaves Arabic and punctuation alone', () => {
    expect(convert('Muxtasar (مختصر) — 1.')).toBe('Muxtasar (مختصر) — 1.');
  });

  it('lists each changed word', () => {
    expect(toNewUzbek('Roʻza kitobi').changes).toEqual([{ from: 'Roʻza', to: 'Röza' }]);
    expect(toNewUzbek('Tahorat kitobi').changes).toEqual([]);
  });

  it('lists a word once per occurrence', () => {
    expect(toNewUzbek('shu, shu').changes).toEqual([
      { from: 'shu', to: 'şu' },
      { from: 'shu', to: 'şu' },
    ]);
  });
});

describe('findUzbekDoubts', () => {
  it('lists words with ʼ after o or g (probably a mistyped ʻ)', () => {
    expect(findUzbekDoubts('moʼmin va Qurʼon, gʼalaba')).toEqual(['moʼmin', 'gʼalaba']);
  });
});
