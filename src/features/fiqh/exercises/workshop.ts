import type { Workshop } from '../questions';

/** What the user entered: animals counted with − / +, or a number (or "none" chosen). */
export type WorkshopAnswer = { counts: Record<string, number> } | { value: string; none: boolean };

/** Arabic-Indic (٠–٩) and Persian (۰–۹) digits as 0–9; the Arabic decimal mark ٫ as "."; ٬ dropped. */
function westernDigits(text: string): string {
  return text
    .replace(/[\u0660-\u0669]/g, (d) => String(d.charCodeAt(0) - 0x0660))
    .replace(/[\u06f0-\u06f9]/g, (d) => String(d.charCodeAt(0) - 0x06f0))
    .replace(/\u066b/g, '.')
    .replace(/\u066c/g, '');
}

/**
 * The ways a typed number can be read: "12,5", "12.5", "37 500" and "٣٧٥٠٠" have one reading. A comma
 * or a dot before groups of exactly three digits has two: "2,375" is 2.375 in Uzbek and Turkish but
 * 2375 in English, "37.500" is 37500 in Turkish. Empty when the text is not a number.
 */
function readNumber(text: string): number[] {
  const compact = westernDigits(text).replace(/\s/g, '');
  const readings: number[] = [];
  const decimal = compact.replace(',', '.');
  if (/^-?\d+(\.\d+)?$/.test(decimal)) readings.push(Number(decimal));
  if (/^-?\d{1,3}([,.]\d{3})+$/.test(compact)) readings.push(Number(compact.replace(/[,.]/g, '')));
  return readings;
}

/**
 * The client's check (its `calcCheck`): a herd answer is right when it equals one of the solutions on
 * every animal; a number is right within 0.011, and "none" is right exactly when nothing is due.
 */
export function checkWorkshop(work: Workshop, answer: WorkshopAnswer): boolean {
  if (work.type === 'herd') {
    if (!('counts' in answer)) return false;
    return work.solutions.some((solution) =>
      work.keys.every((key) => (solution[key] ?? 0) === (answer.counts[key] ?? 0)),
    );
  }
  if (!('none' in answer)) return false;
  if (work.value === null) return answer.none;
  if (answer.none) return false;
  const target = work.value;
  return readNumber(answer.value).some((value) => Math.abs(value - target) < 0.011);
}

/** What "Show solution" shows: the first solution's animals, or the number (null = "none"). */
export function workshopSolution(
  work: Workshop,
): { type: 'herd'; counts: Record<string, number> } | { type: 'num'; value: number | null } {
  if (work.type === 'herd') return { type: 'herd', counts: work.solutions[0] ?? {} };
  return { type: 'num', value: work.value };
}
