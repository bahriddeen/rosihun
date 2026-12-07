import type { Workshop } from '../questions';

/** What the user entered: animals counted with − / +, or a number (or "none" chosen). */
export type WorkshopAnswer = { counts: Record<string, number> } | { value: string; none: boolean };

/** "12,5", "12.5" and "37 500" are all numbers; anything else is not. */
function parseNumber(text: string): number | null {
  const cleaned = text.replace(/\s/g, '').replace(',', '.');
  if (!/^-?\d+(\.\d+)?$/.test(cleaned)) return null;
  return Number(cleaned);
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
  const value = parseNumber(answer.value);
  return value !== null && Math.abs(value - work.value) < 0.011;
}

/** What "Show solution" shows: the first solution's animals, or the number (null = "none"). */
export function workshopSolution(
  work: Workshop,
): { type: 'herd'; counts: Record<string, number> } | { type: 'num'; value: number | null } {
  if (work.type === 'herd') return { type: 'herd', counts: work.solutions[0] ?? {} };
  return { type: 'num', value: work.value };
}
