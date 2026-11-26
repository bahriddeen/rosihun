import { z } from 'zod';

/** `content/manifest.json`: which content this is, where it came from, and how much of it there is. */
export const ManifestSchema = z.object({
  schemaVersion: z.literal(1),
  /** First 16 hex characters of a sha256 over every content file; changes whenever any content changes. */
  contentVersion: z.string().regex(/^[0-9a-f]{16}$/),
  /** sha256 of every input file, by its path relative to the repository root. */
  sources: z.record(z.string(), z.string().regex(/^[0-9a-f]{64}$/)),
  counts: z.record(z.string(), z.number().int().nonnegative()),
});
export type Manifest = z.infer<typeof ManifestSchema>;
