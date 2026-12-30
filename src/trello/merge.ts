import { Quest, QuestState } from '@/quests/types';

/** Everything that is shared with Trello, in one list. */
export type DocQuest = Quest & { abandoned: boolean };
export type Doc = { quests: DocQuest[]; trackedId: string | null };

export const emptyDoc: Doc = { quests: [], trackedId: null };

export const toDoc = (state: QuestState): Doc => ({
  quests: [
    ...state.quests.map((q) => ({ ...q, abandoned: false })),
    ...(state.abandoned ?? []).map((q) => ({ ...q, abandoned: true })),
  ],
  trackedId: state.trackedId,
});

export function applyDoc(state: QuestState, doc: Doc): QuestState {
  const side = (wanted: boolean) =>
    doc.quests.filter((q) => q.abandoned === wanted).map(({ abandoned: _, ...quest }): Quest => quest);
  const next = { ...state, quests: side(false), abandoned: side(true), trackedId: doc.trackedId };
  const text = (s: QuestState) => JSON.stringify([s.quests, s.abandoned ?? [], s.trackedId]);
  return text(next) === text(state) ? state : next;
}

/** A change made here beats one made there; otherwise theirs is news. */
const pick = <T>(base: T | undefined, mine: T, theirs: T) => (base === undefined || mine !== base ? mine : theirs);

type Item = { id: string };

/**
 * Combines two versions of a list, given the version both started from.
 * Something missing on one side was deleted there if the base had it, and is new on the other side if not.
 */
export function mergeList<T extends Item>(
  base: T[],
  mine: T[],
  theirs: T[],
  mergeItem: (base: T | undefined, mine: T, theirs: T) => T,
): T[] {
  const find = (list: T[]) => new Map(list.map((x) => [x.id, x]));
  const [b, m, t] = [find(base), find(mine), find(theirs)];
  const kept = new Map<string, T>();
  for (const id of new Set([...m.keys(), ...t.keys()])) {
    const [mineItem, theirItem] = [m.get(id), t.get(id)];
    if (mineItem && theirItem) kept.set(id, mergeItem(b.get(id), mineItem, theirItem));
    else if (!b.has(id)) kept.set(id, (mineItem ?? theirItem)!);
  }

  const shared = (list: T[]) =>
    list
      .map((x) => x.id)
      .filter((id) => b.has(id) && m.has(id))
      .join();
  const reordered = shared(mine) !== shared(base);
  const [lead, other] = reordered ? [mine, theirs] : [theirs, mine];
  const order = lead.map((x) => x.id).filter((id) => kept.has(id));
  other.forEach((x, i) => {
    if (!kept.has(x.id) || order.includes(x.id)) return;
    const before = other
      .slice(0, i)
      .reverse()
      .find((y) => order.includes(y.id));
    order.splice(before ? order.indexOf(before.id) + 1 : 0, 0, x.id);
  });
  return order.map((id) => kept.get(id)!);
}

function mergeQuest(base: DocQuest | undefined, mine: DocQuest, theirs: DocQuest): DocQuest {
  const completed = pick(base && !!base.completedAt, !!mine.completedAt, !!theirs.completedAt);
  return {
    ...mine,
    title: pick(base?.title, mine.title, theirs.title),
    kind: pick(base?.kind, mine.kind, theirs.kind),
    region: pick(base && (base.region ?? ''), mine.region ?? '', theirs.region ?? '') || undefined,
    description: pick(base && (base.description ?? ''), mine.description ?? '', theirs.description ?? '') || undefined,
    abandoned: pick(base?.abandoned, mine.abandoned, theirs.abandoned),
    completedAt: completed ? (mine.completedAt ?? theirs.completedAt) : null,
    objectives: mergeList(base?.objectives ?? [], mine.objectives, theirs.objectives, (b, m, t) => ({
      id: m.id,
      text: pick(b?.text, m.text, t.text),
      done: pick(b?.done, m.done, t.done),
    })),
    comments: mergeList(base?.comments ?? [], mine.comments, theirs.comments, (b, m, t) => ({
      ...m,
      text: pick(b?.text, m.text, t.text),
      createdAt: t.createdAt,
      editedAt: t.editedAt ?? m.editedAt,
    })),
  };
}

export function merge(base: Doc, mine: Doc, theirs: Doc): Doc {
  const quests = mergeList(base.quests, mine.quests, theirs.quests, mergeQuest);
  const trackedId = pick(base.trackedId, mine.trackedId, theirs.trackedId);
  const trackable = quests.some((q) => q.id === trackedId && !q.abandoned && !q.completedAt);
  return { quests, trackedId: trackable ? trackedId : null };
}

/** Whether two versions mean the same to Trello. Quest order is Trello's to decide. */
export function sameDoc(a: Doc, b: Doc) {
  const text = (doc: Doc) =>
    JSON.stringify([
      doc.trackedId,
      ...doc.quests
        .map((q) => [
          q.id,
          q.title,
          q.kind,
          q.region ?? '',
          q.description ?? '',
          !!q.completedAt,
          q.abandoned,
          q.objectives.map((o) => [o.id, o.text, o.done]),
          q.comments.map((c) => [c.id, c.text]),
        ])
        .sort((x, y) => String(x[0]).localeCompare(String(y[0]))),
    ]);
  return text(a) === text(b);
}
