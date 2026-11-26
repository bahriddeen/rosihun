import { createMMKV } from 'react-native-mmkv';
import type { StateStorage } from 'zustand/middleware';

/**
 * The app's single store for small settings (theme, language, font choices…).
 * MMKV keeps its files in the app's permanent files folder, never in the cache.
 * In Jest, react-native-mmkv swaps in an in-memory store automatically.
 */
export const storage = createMMKV({ id: 'rosihun' });

/** Adapter so Zustand's `persist` middleware can save stores in MMKV. */
export const zustandStorage: StateStorage = {
  getItem: (name) => storage.getString(name) ?? null,
  setItem: (name, value) => {
    storage.set(name, value);
  },
  removeItem: (name) => {
    storage.remove(name);
  },
};
