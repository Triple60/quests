import { Quest } from './types';

export type Result = {
  quest: Quest;
  /** The region, description, objective or comment that matched, when the title alone doesn't explain it. */
  snippet?: { from: 'region' | 'description' | 'objective' | 'comment'; text: string };
};

export const words = (query: string) => query.toLowerCase().split(/\s+/).filter(Boolean);

const has = (text: string, word: string) => text.toLowerCase().includes(word);

/** A long comment, cut down to the part around the match. */
function excerpt(text: string, word: string) {
  const line = text.replace(/\s+/g, ' ');
  const at = line.toLowerCase().indexOf(word);
  if (line.length <= 110 || at < 0) return line;
  const start = at < 50 ? 0 : line.indexOf(' ', at - 40) + 1;
  const end = start + 110;
  return `${start > 0 ? '…' : ''}${line.slice(start, end).trimEnd()}${end < line.length ? '…' : ''}`;
}

/** Every word must appear somewhere in the quest: title, region, description, objectives or comments. */
export function searchQuests(quests: Quest[], query: string): Result[] {
  const wanted = words(query);
  if (!wanted.length) return [];
  const results = quests.flatMap((quest): (Result & { rank: number })[] => {
    const parts = [
      ...(quest.region ? [{ from: 'region' as const, text: quest.region }] : []),
      ...(quest.description ? [{ from: 'description' as const, text: quest.description }] : []),
      ...quest.objectives.map((o) => ({ from: 'objective' as const, text: o.text })),
      ...quest.comments.map((c) => ({ from: 'comment' as const, text: c.text })),
    ];
    if (!wanted.every((w) => has(quest.title, w) || parts.some((p) => has(p.text, w)))) return [];

    const missing = wanted.filter((w) => !has(quest.title, w));
    const rank = (missing.length ? 1 : 0) + (quest.completedAt ? 2 : 0);
    if (!missing.length) return [{ quest, rank }];
    const count = (text: string) => missing.filter((w) => has(text, w)).length;
    const best = parts.reduce((a, b) => (count(b.text) > count(a.text) ? b : a));
    const word = missing.find((w) => has(best.text, w))!;
    return [{ quest, rank, snippet: { from: best.from, text: excerpt(best.text, word) } }];
  });
  return results.sort((a, b) => a.rank - b.rank);
}
