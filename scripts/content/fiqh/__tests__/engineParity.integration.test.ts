import { existsSync } from 'node:fs';

import fastingEngine from '../../../../content/fiqh/fasting/engine';
import najasatEngine from '../../../../content/fiqh/najasat/engine';
import zakatEngine from '../../../../content/fiqh/zakat/engine';
import { LANGS } from '../../../../src/content/schema/common';
import type { QuizEngine } from '../../../../src/features/fiqh/engineTypes';
import { createRng } from '../../../../src/features/fiqh/rng';
import { SOURCES } from '../../paths';
import { loadQuizApp } from '../loadQuizApp';

jest.setTimeout(300_000);

const haveResources = existsSync(SOURCES.quizApps.zakat);
const describeIfResources = haveResources ? describe : describe.skip;
if (!haveResources) console.warn('resources/ is missing: skipping the engine parity test');

const COPIES: Record<'zakat' | 'najasat' | 'fasting', QuizEngine> = {
  zakat: zakatEngine,
  najasat: najasatEngine,
  fasting: fastingEngine,
};
const SEEDS = 100;
const plain = (value: unknown): unknown => JSON.parse(JSON.stringify(value)) as unknown;

describeIfResources('the copied question engines make exactly what the HTML quiz apps make', () => {
  describe.each(['zakat', 'najasat', 'fasting'] as const)('%s', (chapter) => {
    const original = loadQuizApp(SOURCES.quizApps[chapter]);
    const copy = COPIES[chapter];
    const categories = Object.keys(copy.GENS);

    it('has the same question makers', () => {
      expect(categories).toEqual(Object.keys(original.engine.GENS as object));
    });

    it.each(LANGS)(`every generated question, in %s, for ${SEEDS} seeds`, (lang) => {
      for (const category of categories) {
        for (let seed = 1; seed <= SEEDS; seed++) {
          original.setLang(lang);
          original.setRng(createRng(seed));
          copy.setLang(lang);
          copy.setRng(createRng(seed));
          const made = copy.GENS[category]?.();
          expect([category, seed, plain(made)]).toEqual([category, seed, original.callIn('GENS', category)]);
        }
      }
    });

    it.each(LANGS)('the matching, sorting and table exercises, in %s', (lang) => {
      const builders = ['concepts', 'matchSets', 'sortSets', ...(copy.matrixSets === undefined ? [] : ['matrixSets'])];
      for (const builder of builders) {
        for (let seed = 1; seed <= 20; seed++) {
          original.setLang(lang);
          original.setRng(createRng(seed));
          copy.setLang(lang);
          copy.setRng(createRng(seed));
          const own = (copy as unknown as Record<string, () => unknown>)[builder]?.();
          expect([builder, seed, plain(own)]).toEqual([builder, seed, original.call(builder)]);
        }
      }
    });
  });
});
