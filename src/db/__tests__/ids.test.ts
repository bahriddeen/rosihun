import { newId } from '../ids';

describe('newId', () => {
  test('lower-case letters and digits, different every time', () => {
    const ids = new Set(Array.from({ length: 500 }, () => newId()));
    expect(ids.size).toBe(500);
    for (const id of ids) expect(id).toMatch(/^[0-9a-z]{20}$/);
  });

  test('a later id sorts after an earlier one', () => {
    const now = jest.spyOn(Date, 'now');
    now.mockReturnValue(1765000000000);
    const earlier = newId();
    now.mockReturnValue(1765000000001);
    const later = newId();
    now.mockRestore();
    expect(later > earlier).toBe(true);
  });
});
