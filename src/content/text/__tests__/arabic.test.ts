import { normalizeArabic } from '../arabic';

describe('normalizeArabic', () => {
  it('removes harakat and unifies alef with hamza', () => {
    expect(normalizeArabic('وَالْمَفْرُوضُ فِي مَسْحِ الرَّأْسِ')).toBe('والمفروض في مسح الراس');
  });

  it('turns alef maqsura into ya', () => {
    expect(normalizeArabic('إِلَى')).toBe('الي');
  });

  it('turns ta marbuta into ha', () => {
    expect(normalizeArabic('الصَّلَاةِ')).toBe('الصلاه');
  });

  it('unifies all alef forms, and hamza on waw and ya', () => {
    expect(normalizeArabic('أ إ آ ٱ مؤمن قائم')).toBe('ا ا ا ا مومن قايم');
  });

  it('removes tatweel, superscript alef and Quranic marks', () => {
    expect(normalizeArabic('الرَّحْمَٰنِ كِـتَـاب ذَٰلِكَ ۖ')).toBe('الرحمن كتاب ذلك');
  });

  it('maps Arabic-Indic digits to ASCII digits', () => {
    expect(normalizeArabic('١٢')).toBe('12');
  });

  it('removes Quran brackets and other punctuation', () => {
    expect(normalizeArabic('﴿قُوا أَنْفُسَكُمْ﴾')).toBe('قوا انفسكم');
    expect(normalizeArabic('«قَالَ»: (نَعَمْ)، [لَا]؛ {بَلَى}؟ - – —')).toBe('قال نعم لا بلي');
  });

  it('gives the same result whatever the harakat', () => {
    expect(normalizeArabic('يَنْوِيَ الطَّهَارَةَ')).toBe(normalizeArabic('يَنِوِيَ الطهارة'));
  });
});
