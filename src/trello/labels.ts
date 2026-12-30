export const TRACKED = 'Tracked';

/** Labels that mean something else to the app. Any other named label on a card is its region. */
export const isReserved = (name: string) => /^(tracked$|ai:)/i.test(name.trim());

/** Tracked is yellow. */
const COLORS = ['green', 'blue', 'orange', 'purple', 'sky', 'lime', 'pink', 'red'];

/** A color no region has yet, while there are any left. */
export function nextColor(labels: { name: string; color?: string | null }[]) {
  const regions = labels.filter((l) => l.name.trim() && !isReserved(l.name));
  const taken = new Set(regions.map((l) => l.color));
  return COLORS.find((c) => !taken.has(c)) ?? COLORS[regions.length % COLORS.length];
}
