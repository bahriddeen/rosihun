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
  writePage(folder: string, html: string): void;
  rename(from: string, to: string): void;
  remove(name: string): void;
  /** The folder's address, ending in `/`. */
  uri(folder: string): string;
};

export type PreparedPage = { uri: string; folder: string };

/**
 * Makes sure this version of the page and its fonts are in the cache, and returns where. The files are
 * written into a temporary folder that is renamed only when complete, so a copy cut short (app closed,
 * storage full) is never used. A complete folder is reused; other page versions are removed.
 */
export async function preparePage(files: PageFiles): Promise<PreparedPage> {
  const name = READER_PAGE_VERSION;
  if (!files.has(name, 'index.html')) {
    const temporary = `${name}.tmp`;
    files.create(temporary);
    await Promise.all(
      READER_FONT_FACES.map((face) => {
        const asset = READER_FONT_FILES[face.file];
        if (asset === undefined) throw new Error(`No bundled font for ${face.file}`);
        return files.copyFont(asset, temporary, face.file);
      }),
    );
    files.writePage(temporary, READER_PAGE_HTML);
    if (files.list().includes(name)) files.remove(name);
    files.rename(temporary, name);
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
    writePage: (name, html) => new File(folder(name), 'index.html').writeSync(html),
    rename: (from, to) => folder(from).rename(to),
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

let prepared: Promise<PreparedPage> | null = null;

/** The page for this app session: prepared once, tried again after a failure. */
export function preparedPage(): Promise<PreparedPage> {
  prepared ??= preparePage(appPageFiles()).catch((error: unknown) => {
    prepared = null;
    throw error;
  });
  return prepared;
}
