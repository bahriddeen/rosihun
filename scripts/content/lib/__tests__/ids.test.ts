import { IdsLockSchema } from '../../../../src/content/schema/idsLock';
import { assignIds, emptyLock, finishIds, type IdsLock, UnclearIdsError } from '../ids';

const makeId = (n: number) => `x-${n}`;

const A = 'وَالْمَفْرُوضُ فِي مَسْحِ الرَّأْسِ مِقْدَارُ النَّاصِيَةِ';
const B = 'وَالْمِرْفَقَانِ وَالْكَعْبَانِ يَدْخُلَانِ فِي الْغَسْلِ';
const C = 'وَسُنَنُ الطَّهَارَةِ غَسْلُ الْيَدَيْنِ قَبْلَ إِدْخَالِهِمَا الإِنَاءَ';
const D = 'وَالطَّهَارَةُ مِنَ الأَحْدَاثِ جَائِزَةٌ بِمَاءِ السَّمَاءِ وَالأَوْدِيَةِ';

function run(lock: IdsLock, items: string[]) {
  return assignIds(lock, 'test', makeId, items);
}

describe('assignIds', () => {
  it('numbers items from 1 on the first run', () => {
    const lock = emptyLock();
    const { ids, report } = run(lock, [A, B, C]);
    expect(ids).toEqual(['x-1', 'x-2', 'x-3']);
    expect(report.added).toEqual(['x-1', 'x-2', 'x-3']);
    expect(lock.scopes.test?.next).toBe(4);
  });

  it('gives the same IDs and an empty report on an unchanged re-run', () => {
    const lock = emptyLock();
    run(lock, [A, B, C]);
    const { ids, report } = run(lock, [A, B, C]);
    expect(ids).toEqual(['x-1', 'x-2', 'x-3']);
    expect(report).toEqual({ scope: 'test', added: [], changed: [], removed: [], unclear: [] });
  });

  it("insertion keeps neighbours' IDs", () => {
    const lock = emptyLock();
    run(lock, [A, B, C]);
    const { ids, report } = run(lock, [A, D, B, C]);
    expect(ids).toEqual(['x-1', 'x-4', 'x-2', 'x-3']);
    expect(report.added).toEqual(['x-4']);
  });

  it('typo fix keeps ID', () => {
    const lock = emptyLock();
    run(lock, [A, B, C]);
    const fixed = B.replace('الْغَسْلِ', 'الْغُسْلِ').replace('يَدْخُلَانِ', 'يدخلون');
    const { ids, report } = run(lock, [A, fixed, C]);
    expect(ids).toEqual(['x-1', 'x-2', 'x-3']);
    expect(report.changed).toEqual(['x-2']);
  });

  it('ignores harakat-only edits entirely', () => {
    const lock = emptyLock();
    run(lock, [A]);
    const { ids, report } = run(lock, ['والمفروض في مسح الراس مقدار الناصيه']);
    expect(ids).toEqual(['x-1']);
    expect(report.changed).toEqual([]);
  });

  it('duplicates keep order', () => {
    const lock = emptyLock();
    const first = run(lock, [A, B, A]).ids;
    const second = run(lock, [A, B, A]).ids;
    expect(first).toEqual(['x-1', 'x-2', 'x-3']);
    expect(second).toEqual(first);
  });

  it('marks a removed item and keeps its entry', () => {
    const lock = emptyLock();
    run(lock, [A, B, C]);
    const { ids, report } = run(lock, [A, C]);
    expect(ids).toEqual(['x-1', 'x-3']);
    expect(report.removed).toEqual(['x-2']);
    expect(lock.scopes.test?.entries['x-2']?.removed).toBe(true);
  });

  it('never reuses a removed ID, even when the same text comes back', () => {
    const lock = emptyLock();
    run(lock, [A, B]);
    run(lock, [A]);
    const { ids } = run(lock, [A, B]);
    expect(ids).toEqual(['x-1', 'x-3']);
  });

  it('reports an unclear match when two old items fit almost equally well', () => {
    const lock = emptyLock();
    const base = 'قَالَ أَبُو حَنِيفَةَ رَحِمَهُ اللَّهُ تَعَالَى فِي هَذِهِ الْمَسْأَلَةِ';
    run(lock, [`${base} الْأُولَى`, `${base} الثَّانِيَةِ`]);
    const { report } = run(lock, [`${base} الثَّالِثَةِ`]);
    expect(report.unclear).toHaveLength(1);
    expect(report.unclear[0]?.index).toBe(0);
    expect(report.unclear[0]?.candidates.sort()).toEqual(['x-1', 'x-2']);
    expect(() => finishIds([report])).toThrow(UnclearIdsError);
  });

  it('tells apart long texts that open the same way, by their endings', () => {
    const lock = emptyLock();
    const opening = 'قَالَ رَحِمَهُ اللَّهُ تَعَالَى وَهَذَا الَّذِي ذَكَرَهُ الشَّيْخُ هُوَ قَوْلُ أَصْحَابِنَا جَمِيعًا فِي الْمَذْهَبِ';
    const first = `${opening} وَأَمَّا الْمَاءُ الْمُسْتَعْمَلُ فَطَاهِرٌ غَيْرُ مُطَهِّرٍ`;
    const second = `${opening} وَأَمَّا التَّيَمُّمُ فَضَرْبَتَانِ لِلْوَجْهِ وَالْيَدَيْنِ`;
    run(lock, [first, second]);
    const firstFixed = first.replace('فَطَاهِرٌ', 'فطاهر جدا');
    const secondFixed = second.replace('فَضَرْبَتَانِ', 'فَضَرْبَتَين');
    const { ids, report } = run(lock, [secondFixed, firstFixed]);
    expect(ids).toEqual(['x-2', 'x-1']);
    expect(report.changed.sort()).toEqual(['x-1', 'x-2']);
    expect(report.unclear).toEqual([]);
  });

  it('keeps scopes apart', () => {
    const lock = emptyLock();
    assignIds(lock, 'one', (n) => `one-${n}`, [A]);
    const { ids } = assignIds(lock, 'two', (n) => `two-${n}`, [A]);
    expect(ids).toEqual(['two-1']);
  });

  it('writes a lock that passes its schema', () => {
    const lock = emptyLock();
    run(lock, [A, '  Boʻlgan  ']);
    const parsed = IdsLockSchema.parse(lock);
    expect(parsed.scopes.test?.entries['x-2']?.sample).toBe('Boʻlgan');
    expect(parsed.scopes.test?.entries['x-1']?.fp).toMatch(/^[0-9a-f]{16}$/);
    expect(parsed.scopes.test?.entries['x-1']?.end).toBe(A.slice(-40));
  });
});

describe('finishIds', () => {
  it('passes when nothing is unclear', () => {
    expect(() =>
      finishIds([{ scope: 's', added: ['a'], changed: [], removed: [], unclear: [] }]),
    ).not.toThrow();
  });
});
