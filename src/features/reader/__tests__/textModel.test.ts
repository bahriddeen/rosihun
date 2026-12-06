import { anchorText, displayText } from '../textModel';

describe('anchorText', () => {
  test('tags and footnote marks removed, entities decoded, spaces kept', () => {
    expect(
      anchorText(
        '<p id="x">قَالَ <strong>اللَّهُ</strong><sup class="footnote-ref"><a href="#fn1" id="fnref1">[1]</a></sup> تَعَالَى</p>',
      ),
    ).toBe('قَالَ اللَّهُ تَعَالَى');
    expect(anchorText('<p id="y"> &quot;نَصٌّ&quot; <span class="quran">{آيَةٌ}</span> </p>')).toBe(
      ' "نَصٌّ" {آيَةٌ} ',
    );
  });
});

describe('displayText', () => {
  test('harakat on: the text as it is, maps are identity', () => {
    const shown = displayText('مَسْحِ', true);
    expect(shown.text).toBe('مَسْحِ');
    expect(shown.toSource).toEqual([0, 1, 2, 3, 4, 5, 6]);
  });

  test('harakat off drops the marks and keeps both index maps', () => {
    const source = 'مَسْحِ الرَّأْسِ';
    const shown = displayText(source, false);
    expect(shown.text).toBe('مسح الرأس');
    // Every shown letter maps back to the same letter in the source…
    for (let i = 0; i < shown.text.length; i++)
      expect(source[shown.toSource[i] ?? -1]).toBe(shown.text[i]);
    // …and every source position maps to where it shows (a mark: the next shown letter).
    expect(shown.toDisplay[0]).toBe(0);
    expect(shown.toDisplay[1]).toBe(1); // the fatha after م
    expect(shown.toDisplay[source.length]).toBe(shown.text.length);
    expect(shown.toSource[shown.text.length]).toBe(source.length);
  });

  test('superscript alef (U+0670) is a mark too', () => {
    expect(displayText('هٰذَا', false).text).toBe('هذا');
  });
});
