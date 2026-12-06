import type { TFunction } from 'i18next';

const pad = (n: number) => String(n).padStart(2, '0');

/**
 * When a note was made, as the notes lists show it (Tab-Reader.dc.html): "Bugun, 14:20", "Keça, 09:05",
 * else the date as 30.11.2026 (digits read the same in every language; month names would need Intl).
 */
export function formatWhen(at: number, now: number, t: TFunction): string {
  const date = new Date(at);
  const time = `${pad(date.getHours())}:${pad(date.getMinutes())}`;
  const today = new Date(now);
  today.setHours(0, 0, 0, 0);
  const day = new Date(at);
  day.setHours(0, 0, 0, 0);
  const daysAgo = Math.round((today.getTime() - day.getTime()) / 86_400_000);
  if (daysAgo === 0) return t('common.today', { time });
  if (daysAgo === 1) return t('common.yesterday', { time });
  return `${pad(date.getDate())}.${pad(date.getMonth() + 1)}.${date.getFullYear()}`;
}
