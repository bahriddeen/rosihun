import { readFileSync } from 'node:fs';
import { join } from 'node:path';

import { AccessSchema } from '../access';
import { IdSchema, LocalizedSchema } from '../common';
import { ManifestSchema } from '../manifest';

describe('LocalizedSchema', () => {
  it('accepts text in all three languages', () => {
    expect(LocalizedSchema.parse({ uz: 'a', tr: 'b', ar: 'ج' })).toEqual({
      uz: 'a',
      tr: 'b',
      ar: 'ج',
    });
  });

  it('rejects an empty language', () => {
    expect(LocalizedSchema.safeParse({ uz: 'a', tr: '', ar: 'b' }).success).toBe(false);
  });

  it('rejects a missing language', () => {
    expect(LocalizedSchema.safeParse({ uz: 'a', ar: 'b' }).success).toBe(false);
  });
});

describe('IdSchema', () => {
  it.each(['quduri-k01', 'quduri-k01-p0001', 'qd-0001', 'zakat-question-001'])(
    'accepts %s',
    (id) => {
      expect(IdSchema.safeParse(id).success).toBe(true);
    },
  );

  it.each(['Quduri-K01', 'quduri_k01', '-k01', 'k01-', 'k01--p1', ''])('rejects %s', (id) => {
    expect(IdSchema.safeParse(id).success).toBe(false);
  });
});

describe('the access file (docs/PLAN.md Q2)', () => {
  const access = AccessSchema.parse(
    JSON.parse(
      readFileSync(join(__dirname, '../../../../scripts/content/config/access.json'), 'utf8'),
    ),
  );

  it('keeps the Quduri free and the commentaries premium', () => {
    expect(access.books).toEqual({ quduri: 'free', jawhara: 'premium', lubab: 'premium' });
  });

  it('keeps test volume 1 free and volumes 2–4 premium', () => {
    expect(access.testVolumes).toEqual({
      '1': 'free',
      '2': 'premium',
      '3': 'premium',
      '4': 'premium',
    });
  });

  it('keeps Zakat free and Najasat and Fasting premium', () => {
    expect(access.fiqh).toEqual({ zakat: 'free', najasat: 'premium', fasting: 'premium' });
  });
});

describe('ManifestSchema', () => {
  it('accepts a manifest', () => {
    const manifest = {
      schemaVersion: 1,
      contentVersion: '0123456789abcdef',
      sources: { 'resources/a.docx': 'f'.repeat(64) },
      counts: { questions: 1171 },
    };
    expect(ManifestSchema.parse(manifest)).toEqual(manifest);
  });

  it('rejects a content version that is not 16 hex characters', () => {
    const manifest = { schemaVersion: 1, contentVersion: 'v1', sources: {}, counts: {} };
    expect(ManifestSchema.safeParse(manifest).success).toBe(false);
  });
});
