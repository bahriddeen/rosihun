import { z } from 'zod';

/** Shared building blocks for every content schema. Used by the build script, `content:check` and the app. */

export const LANGS = ['uz', 'tr', 'ar'] as const;
export type Lang = (typeof LANGS)[number];

const nonEmptyText = z.string().trim().min(1);

/** A text in all three languages, none of them empty. */
export const LocalizedSchema = z.object({ uz: nonEmptyText, tr: nonEmptyText, ar: nonEmptyText });
export type Localized = z.infer<typeof LocalizedSchema>;

/** Permanent content IDs: lower-case letters and digits in parts joined by single hyphens, e.g. `quduri-k01-p0001`. */
export const IdSchema = z.string().regex(/^[a-z0-9]+(-[a-z0-9]+)*$/, 'not a valid content ID');

export const TierSchema = z.enum(['free', 'premium']);
export type Tier = z.infer<typeof TierSchema>;
