import { Asset } from 'expo-asset';
import { Directory, File, Paths } from 'expo-file-system';

import { READER_FONT_FACES } from './fontFaces';
import { READER_FONT_FILES } from './fontFiles';
import { READER_PAGE_HTML, READER_PAGE_VERSION } from './readerPage.generated';

/**
 * The reader page lives in the cache as `reader/<page version>/index.html` with its fonts in `fonts/`
 * beside it: a web view can open a file and the files next to it, but not the app's bundled assets.
 */

/** The file operations on the `reader` folder (by folder name); the app's own are `appPageFiles()`. */
export type PageFiles = {
  /** The names in the reader folder. */
  list(): string[];
  has(folder: string, file: string): boolean;
  /** Makes an empty folder with an empty `fonts/` inside, replacing any folder of that name. */
  create(folder: string): void;
  /** Copies one bundled font into `folder/fonts/file`. */
  copyFont(asset: number, folder: string, file: string): Promise<void>;
  /** Writes `folder/index.html` whole or not at all: the folder counts as complete once it is there. */
  writePage(folder: string, html: string): void;
  remove(name: string): void;
  /** The folder's address, ending in `/`. */
  uri(folder: string): string;
};

export type PreparedPage = { uri: string; folder: string };

/**
 * Makes sure this version of the page and its fonts are in the cache, and returns where. The fonts go
 * straight into the final folder and `index.html` comes last, so a copy cut short (app closed, storage
 * full) has no page and is made again next time. A complete folder is reused; other names are removed.
 * The folder is never renamed: below Android 8, expo-file-system renames a folder by copying it empty.
 */
export async function preparePage(files: PageFiles): Promise<PreparedPage> {
  const name = READER_PAGE_VERSION;
  if (!files.has(name, 'index.html')) {
    files.create(name);
    await Promise.all(
      READER_FONT_FACES.map((face) => {
        const asset = READER_FONT_FILES[face.file];
        if (asset === undefined) throw new Error(`No bundled font for ${face.file}`);
        return files.copyFont(asset, name, face.file);
      }),
    );
    files.writePage(name, READER_PAGE_HTML);
  }
  for (const other of files.list()) if (other !== name) files.remove(other);
  const folder = files.uri(name);
  return { folder, uri: `${folder}index.html` };
}

/** The real `reader` folder in the app's cache. */
export function appPageFiles(): PageFiles {
  const root = new Directory(Paths.cache, 'reader');
  root.create({ intermediates: true, idempotent: true });
  const folder = (name: string) => new Directory(root, name);
  return {
    list: () => root.list().map((entry) => entry.name),
    has: (name, file) => new File(folder(name), file).exists,
    create: (name) => {
      const created = folder(name);
      if (created.exists) created.delete();
      created.create();
      new Directory(created, 'fonts').create();
    },
    copyFont: async (asset, name, file) => {
      const font = await Asset.fromModule(asset).downloadAsync();
      if (!font.localUri) throw new Error(`Font ${file} has no local file`);
      await new File(font.localUri).copy(new File(folder(name), 'fonts', file));
    },
    writePage: (name, html) => {
      // A file (unlike a folder) renames correctly on every Android version.
      const partial = new File(folder(name), 'index.html.partial');
      partial.writeSync(html);
      partial.rename('index.html');
    },
    remove: (name) => {
      const entry = folder(name);
      if (entry.exists) entry.delete();
      else new File(root, name).delete();
    },
    uri: (name) => {
      const { uri } = folder(name);
      return uri.endsWith('/') ? uri : `${uri}/`;
    },
  };
}

let preparing: Promise<PreparedPage> | null = null;

/**
 * The page, checked again at every call (the system may clear the cache while the app runs) and made
 * again when its files are gone; calls made while it is being prepared share that one preparation.
 */
export function preparedPage(): Promise<PreparedPage> {
  preparing ??= preparePage(appPageFiles()).finally(() => {
    preparing = null;
  });
  return preparing;
}
