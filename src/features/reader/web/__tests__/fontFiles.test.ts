import { READER_FONT_FACES } from '../fontFaces';
import { READER_FONT_FILES } from '../fontFiles';

test('every font file the page loads has a bundled asset, and nothing else', () => {
  expect(Object.keys(READER_FONT_FILES).sort()).toEqual(
    READER_FONT_FACES.map((face) => face.file).sort(),
  );
  for (const asset of Object.values(READER_FONT_FILES)) expect(typeof asset).toBe('number');
});
