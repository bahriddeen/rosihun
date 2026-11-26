import { z } from 'zod';

import { TierSchema } from './common';

/**
 * What is free and what needs Premium (docs/PLAN.md Q2). It lives in one file,
 * `scripts/content/config/access.json`, so the client can still change the split.
 */
export const AccessSchema = z.object({
  books: z.record(z.enum(['quduri', 'jawhara', 'lubab']), TierSchema),
  testVolumes: z.record(z.enum(['1', '2', '3', '4']), TierSchema),
  fiqh: z.record(z.enum(['zakat', 'najasat', 'fasting']), TierSchema),
});
export type Access = z.infer<typeof AccessSchema>;
