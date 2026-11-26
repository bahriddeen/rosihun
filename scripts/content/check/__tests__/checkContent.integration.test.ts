import { CONTENT_DIR } from '../../paths';
import { checkContent } from '../checkContent';

jest.setTimeout(120_000);

describe('content:check on the real content/ folder', () => {
  const result = checkContent(CONTENT_DIR);

  it('finds no problem', () => {
    expect(result.issues).toEqual([]);
  });

  it('lists the emoji the fiqh chapters use (some need icons on older Android, docs/PLAN.md §9.14)', () => {
    expect(result.emoji).toEqual(expect.arrayContaining(['🐪', '🫏']));
  });
});
