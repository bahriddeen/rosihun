/** Answer letters and numbers as the client's files write them, in Latin or Arabic script. */

const LETTERS: Record<string, 0 | 1 | 2 | 3> = { A: 0, B: 1, C: 2, D: 3, أ: 0, ب: 1, ج: 2, د: 3 };

/** A–D or أ ب ج د → 0–3; null for anything else. */
export function answerIndex(letter: string): 0 | 1 | 2 | 3 | null {
  return LETTERS[letter.trim().toUpperCase()] ?? null;
}

/** "12" or "١٢" → 12; NaN when it is not a number. */
export function toNumber(digits: string): number {
  const ascii = digits.trim().replace(/[٠-٩]/g, (d) => String(d.charCodeAt(0) - 0x0660));
  return /^\d+$/.test(ascii) ? Number(ascii) : Number.NaN;
}
