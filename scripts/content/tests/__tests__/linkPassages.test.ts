import type { ChapterParagraphs } from '../../lib/readChapters';
import { linkPassage } from '../linkPassages';

const chapters: ChapterParagraphs[] = [
  {
    chapterId: 'q-k01-1',
    kitabId: 'q-k01',
    paragraphs: [
      { id: 'q-k01-p0001', text: 'كِتَابُ الطَّهَارَةِ' },
      { id: 'q-k01-p0002', text: 'فَفَرْضُ الطَّهَارَةِ غَسْلُ الْأَعْضَاءِ الثَّلَاثَةِ وَمَسْحُ الرَّأْسِ.' },
      { id: 'q-k01-p0003', text: 'وَالْمِرْفَقَانِ وَالْكَعْبَانِ يَدْخُلَانِ فِي الْغَسْلِ.' },
      { id: 'q-k01-p0004', text: 'وَسُنَنُ الطَّهَارَةِ غَسْلُ الْيَدَيْنِ قَبْلَ إِدْخَالِهِمَا الإِنَاءَ.' },
      { id: 'q-k01-p0005', text: 'وَيُسْتَحَبُّ لِلْمُتَوَضِّئِ أَنْ يَنْوِيَ الطَّهَارَةَ.' },
    ],
  },
  {
    chapterId: 'q-k02-1',
    kitabId: 'q-k02',
    paragraphs: [
      { id: 'q-k02-p0001', text: 'كِتَابُ الصَّلَاةِ' },
      { id: 'q-k02-p0002', text: 'وَالْمِرْفَقَانِ وَالْكَعْبَانِ يَدْخُلَانِ فِي الْغَسْلِ.' },
    ],
  },
];

describe('linkPassage', () => {
  it('links an exact passage to its paragraph', () => {
    expect(linkPassage('وَالْمِرْفَقَانِ وَالْكَعْبَانِ يَدْخُلَانِ فِي الْغَسْلِ.', chapters, 'q-k01')).toEqual({
      chapterId: 'q-k01-1',
      paragraphIds: ['q-k01-p0003'],
    });
  });

  it('links a passage of excerpts joined with … to the run of paragraphs they span', () => {
    const passage = 'وَالْمِرْفَقَانِ وَالْكَعْبَانِ يَدْخُلَانِ … أَنْ يَنْوِيَ الطَّهَارَةَ';
    expect(linkPassage(passage, chapters, 'q-k01')?.paragraphIds).toEqual([
      'q-k01-p0003',
      'q-k01-p0004',
      'q-k01-p0005',
    ]);
  });

  it('accepts three dots as well as the ellipsis character', () => {
    expect(
      linkPassage('غَسْلُ الْأَعْضَاءِ الثَّلَاثَةِ... وَالْكَعْبَانِ يَدْخُلَانِ فِي', chapters, 'q-k01')?.paragraphIds,
    ).toEqual(['q-k01-p0002', 'q-k01-p0003']);
  });

  it('accepts a slash between excerpts', () => {
    expect(
      linkPassage('غَسْلُ الْأَعْضَاءِ الثَّلَاثَةِ / وَالْكَعْبَانِ يَدْخُلَانِ فِي', chapters, 'q-k01')?.paragraphIds,
    ).toEqual(['q-k01-p0002', 'q-k01-p0003']);
  });

  it('ignores different harakat and punctuation', () => {
    expect(
      linkPassage('والمرفقان والكعبان يدخلان في الغسل', chapters, 'q-k01')?.paragraphIds,
    ).toEqual(['q-k01-p0003']);
  });

  it('prefers the topic kitab when the same text appears twice', () => {
    expect(linkPassage('وَالْمِرْفَقَانِ وَالْكَعْبَانِ يَدْخُلَانِ', chapters, 'q-k02')?.paragraphIds).toEqual([
      'q-k02-p0002',
    ]);
  });

  it('searches the whole book when the text is not in the topic kitab', () => {
    expect(linkPassage('أَنْ يَنْوِيَ الطَّهَارَةَ', chapters, 'q-k02')?.paragraphIds).toEqual([
      'q-k01-p0005',
    ]);
  });

  it('returns null when any excerpt is not in the book', () => {
    expect(
      linkPassage('وَالْمِرْفَقَانِ وَالْكَعْبَانِ يَدْخُلَانِ … نَصٌّ غَيْرُ مَوْجُودٍ فِي الْكِتَابِ', chapters, 'q-k01'),
    ).toBeNull();
  });

  it('gives no link when the text fits several places and only a unique place is allowed', () => {
    // Commentary excerpts such as «وَقَدْ بَيَّنَّا ذَلِكَ» appear all over al-Jawhara: a guess would open the wrong page.
    expect(
      linkPassage('وَالْمِرْفَقَانِ وَالْكَعْبَانِ يَدْخُلَانِ', chapters, null, { onlyIfUnique: true }),
    ).toBeNull();
    expect(
      linkPassage('أَنْ يَنْوِيَ الطَّهَارَةَ', chapters, null, { onlyIfUnique: true })?.paragraphIds,
    ).toEqual(['q-k01-p0005']);
  });

  it('takes the tightest fit when every fit points to the same place', () => {
    // «الطهارة غسل» is in p0002 and p0004; the excerpt after it is in p0005, so the quote starts at p0004.
    const passage = 'الطَّهَارَةِ غَسْلُ … أَنْ يَنْوِيَ الطَّهَارَةَ';
    expect(linkPassage(passage, chapters, null, { onlyIfUnique: true })?.paragraphIds).toEqual([
      'q-k01-p0004',
      'q-k01-p0005',
    ]);
  });

  it('returns null when the excerpts are far apart', () => {
    const far = 'كِتَابُ الطَّهَارَةِ … كِتَابُ الصَّلَاةِ';
    expect(linkPassage(far, chapters, null, { maxSpan: 3 })).toBeNull();
  });
});
