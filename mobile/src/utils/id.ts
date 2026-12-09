/** Generates a collision-resistant local UUID-like identifier without native crypto dependencies. */
export function createId(prefix = 'id'): string {
  const timePart = Date.now().toString(36);
  const randA = Math.floor(Math.random() * 0xffffffff)
    .toString(36)
    .padStart(6, '0');
  const randB = Math.floor(Math.random() * 0xffffffff)
    .toString(36)
    .padStart(6, '0');
  return `${prefix}_${timePart}_${randA}${randB}`;
}
