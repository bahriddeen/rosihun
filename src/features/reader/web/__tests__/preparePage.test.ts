import { READER_FONT_FACES } from '../fontFaces';
import { type PageFiles, preparePage } from '../preparePage';
import { READER_PAGE_HTML, READER_PAGE_VERSION } from '../readerPage.generated';

/** An in-memory reader folder: folder name → file names (and the page's text). */
function memoryFiles(initial: Record<string, string[]> = {}) {
  const folders = new Map<string, Map<string, string>>(
    Object.entries(initial).map(([name, files]) => [name, new Map(files.map((f) => [f, '']))]),
  );
  const copied: string[] = [];
  const steps: string[] = [];
  const files: PageFiles = {
    list: () => [...folders.keys()],
    has: (folder, file) => folders.get(folder)?.has(file) ?? false,
    create: (folder) => {
      folders.set(folder, new Map());
    },
    copyFont: async (_asset, folder, file) => {
      await Promise.resolve();
      copied.push(file);
      steps.push('font');
      folders.get(folder)?.set(`fonts/${file}`, '');
    },
    writePage: (folder, html) => {
      steps.push('page');
      folders.get(folder)?.set('index.html', html);
    },
    remove: (name) => {
      folders.delete(name);
    },
    uri: (folder) => `file:///cache/reader/${folder}/`,
  };
  return { files, folders, copied, steps };
}

test('the first time, writes the page and its 12 fonts into a folder named after the page version', async () => {
  const { files, folders, copied, steps } = memoryFiles();
  const page = await preparePage(files);
  expect(page).toEqual({
    folder: `file:///cache/reader/${READER_PAGE_VERSION}/`,
    uri: `file:///cache/reader/${READER_PAGE_VERSION}/index.html`,
  });
  expect(copied.sort()).toEqual(READER_FONT_FACES.map((face) => face.file).sort());
  // No folder rename: below Android 8, expo-file-system renames a folder as an empty copy (issue R1).
  expect(steps).toEqual([...READER_FONT_FACES.map(() => 'font'), 'page']);
  expect(folders.get(READER_PAGE_VERSION)?.get('index.html')).toBe(READER_PAGE_HTML);
  expect([...folders.keys()]).toEqual([READER_PAGE_VERSION]);
});

test('reuses a complete folder without copying anything', async () => {
  const { files, copied } = memoryFiles({ [READER_PAGE_VERSION]: ['index.html'] });
  await preparePage(files);
  expect(copied).toEqual([]);
});

test('replaces a copy cut short and removes older page versions', async () => {
  const { files, folders, copied } = memoryFiles({
    [`${READER_PAGE_VERSION}.tmp`]: ['fonts/Amiri_400Regular.ttf'],
    [READER_PAGE_VERSION]: ['fonts/Amiri_400Regular.ttf'],
    '0123456789ab': ['index.html'],
  });
  await preparePage(files);
  expect(copied).toHaveLength(12);
  expect([...folders.keys()]).toEqual([READER_PAGE_VERSION]);
  expect(folders.get(READER_PAGE_VERSION)?.has('index.html')).toBe(true);
});

test('a failed font copy leaves no folder that looks complete', async () => {
  const { files, folders } = memoryFiles();
  files.copyFont = async () => {
    throw new Error('disk full');
  };
  await expect(preparePage(files)).rejects.toThrow('disk full');
  expect(folders.get(READER_PAGE_VERSION)?.has('index.html') ?? false).toBe(false);
});

test('the app-wide preparation reports a failure as a rejection, never as a thrown error', async () => {
  // jest-expo has no real file system, so opening the cache folder fails here.
  const { preparedPage } = jest.requireActual<typeof import('../preparePage')>('../preparePage');
  let result: Promise<unknown> | null = null;
  expect(() => {
    result = preparedPage();
  }).not.toThrow();
  await expect(result).rejects.toBeInstanceOf(Error);
});
