const LETTERS = '0123456789abcdefghijklmnopqrstuvwxyz';

/**
 * A new row id: the time in base 36 (8 letters until 2059) and 12 random letters. Ids made later sort
 * later, and two made at the same moment still differ. Only this phone creates rows, so this is enough.
 */
export function newId(): string {
  let random = '';
  for (let i = 0; i < 12; i++) random += LETTERS[Math.floor(Math.random() * 36)];
  return Date.now().toString(36) + random;
}
