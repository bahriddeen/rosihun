import { existsSync } from 'node:fs';

import { SOURCES } from '../../paths';
import { loadQuizApp } from '../loadQuizApp';

const haveResources = existsSync(SOURCES.quizApps.zakat);
const describeIfResources = haveResources ? describe : describe.skip;
if (!haveResources) console.warn('resources/ is missing: skipping the quiz-app loader tests');

describeIfResources('loadQuizApp on the client apps', () => {
  it('runs the Zakat engine and gives its concept questions in each language', () => {
    const app = loadQuizApp(SOURCES.quizApps.zakat);
    app.setLang('ar');
    const ar = app.call('concepts') as { q: string; o: string[] }[];
    app.setLang('tr');
    const tr = app.call('concepts') as { q: string; o: string[] }[];
    expect(ar.length).toBeGreaterThan(10);
    expect(tr).toHaveLength(ar.length);
    expect(ar[0]?.o).toHaveLength(4);
    expect(ar[0]?.q).not.toBe(tr[0]?.q);
  });

  it('runs a generator with an injected random function, and repeats it exactly', () => {
    const app = loadQuizApp(SOURCES.quizApps.zakat);
    app.setLang('tr');
    app.setRng(() => 0.5);
    const first = app.callIn('GENS', 'nakit');
    app.setRng(() => 0.5);
    expect(app.callIn('GENS', 'nakit')).toEqual(first);
    expect(first).toEqual(expect.objectContaining({ q: expect.any(String) }));
  });

  it("reads the UI script's reference tables without drawing the page", () => {
    const app = loadQuizApp(SOURCES.quizApps.fasting, ['REF']);
    const ref = app.ui.REF as Record<string, string>;
    expect(Object.keys(ref).sort()).toEqual(['ar', 'tr', 'uz']);
    expect(ref.tr).toContain('<table>');
  });

  it('keeps every app apart', () => {
    const zakat = loadQuizApp(SOURCES.quizApps.zakat);
    const fasting = loadQuizApp(SOURCES.quizApps.fasting);
    expect(Object.keys(zakat.engine)).not.toEqual(Object.keys(fasting.engine));
  });
});
