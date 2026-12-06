import { i18n, initI18n } from '@/lib/i18n';

import { formatWhen } from '../formatWhen';

initI18n('uz');
const t = i18n.getFixedT('uz');
// 6 Dec 2026, 15:00 local time.
const NOW = new Date(2026, 11, 6, 15, 0).getTime();

test('today and yesterday by name, with the time', () => {
  expect(formatWhen(new Date(2026, 11, 6, 9, 5).getTime(), NOW, t)).toBe('Bugun, 09:05');
  expect(formatWhen(new Date(2026, 11, 5, 23, 59).getTime(), NOW, t)).toBe('Keça, 23:59');
});

test('older days as a date', () => {
  expect(formatWhen(new Date(2026, 10, 30, 8, 0).getTime(), NOW, t)).toBe('30.11.2026');
  expect(formatWhen(new Date(2025, 11, 6, 15, 0).getTime(), NOW, t)).toBe('06.12.2025');
});
