import { z } from 'zod';

import { IdSchema } from './common';

/**
 * `content/ids.lock.json`: every ID ever issued, per scope (e.g. `quduri:questions`).
 * Append-only: entries are never deleted, only marked `removed`, so an ID is never given to
 * a different item and the user's highlights, notes and test history keep pointing at the right place.
 */
export const IdsLockEntrySchema = z.object({
  /** Fingerprint: first 16 hex characters of a sha256 of the normalized text. */
  fp: z.string().regex(/^[0-9a-f]{16}$/),
  /** The start of the text, so a person reading the lock file can see what the ID is. */
  sample: z.string(),
  /** The last 40 characters, so two long texts that open the same way can still be told apart. */
  end: z.string(),
  removed: z.literal(true).optional(),
});

export const IdsLockSchema = z.object({
  version: z.literal(1),
  scopes: z.record(
    z.string(),
    z.object({
      /** The number the next new ID in this scope gets. */
      next: z.number().int().positive(),
      entries: z.record(IdSchema, IdsLockEntrySchema),
    }),
  ),
});
export type IdsLock = z.infer<typeof IdsLockSchema>;
