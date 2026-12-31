import { QuestKind } from '@/quests/types';

import { Api, Refused, Unreachable } from './api';
import { isReserved, nextColor, TRACKED } from './labels';
import { Doc, DocQuest, emptyDoc, merge } from './merge';

/** What we remember between syncs. */
export type Meta = {
  version: 1;
  boardId: string;
  boardUrl: string;
  lists: Record<QuestKind, string>;
  trackedLabel: string;
  /** Ids given here -> ids given by Trello. Things that began in Trello keep Trello's id. */
  links: Record<string, string>;
  /** Trello ids we created, and when, in case a read right after doesn't show them yet. */
  fresh: Record<string, number>;
  /** How things stood on Trello after the last complete sync. */
  base: Doc;
  /** The browser tab that synced last, and when. */
  writer?: string;
  writtenAt?: number;
};

/** The board was closed, deleted, or is outside what this login may open. */
export class BoardLost extends Error {}

/** There is no board yet, and Trello won't let us make one. */
export class BoardNeeded extends Error {}

type CheckItem = { id: string; name: string; state: 'complete' | 'incomplete'; pos: number };
type Checklist = { id: string; pos: number; checkItems: CheckItem[] };
type Card = {
  id: string;
  name: string;
  desc?: string;
  idList: string;
  idBoard: string;
  closed: boolean;
  dueComplete: boolean;
  dateCompleted?: string | null;
  dateLastActivity: string;
  pos: number;
  idLabels: string[];
  checklists?: Checklist[];
};
type CommentAction = {
  id: string;
  date: string;
  data: { text: string; dateLastEdited?: string; card?: { id: string } };
};
type Named = { id: string; name: string; closed?: boolean };
type Label = Named & { color?: string | null };
type Board = Named & { url: string; lists: Named[]; labels: Label[] };

const LISTS: Record<QuestKind, string> = { main: 'Main quests', side: 'Side quests' };
const ABOUT = 'Made by the Quests app. Each card is a quest.';
const PAGE = 1000;
const FRESH = 3 * 60_000;

const byPos = (a: { pos: number }, b: { pos: number }) => a.pos - b.pos;

/** Trello ids begin with the time they were made. */
const madeAt = (id: string) => new Date(parseInt(id.slice(0, 8), 16) * 1000).toISOString();

const named = (list: Named[], name: string) =>
  list.find((x) => !x.closed && x.name.trim().toLowerCase() === name.toLowerCase());

/** Trello sometimes answers with a web page. */
const plain = (answer: string) =>
  answer
    .replace(/<[^>]*>/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 200) || 'No reason given';

/** Finds the quest board, or makes one. */
export async function setUp(api: Api, workspace: string | null): Promise<Meta> {
  const boards = await api.get<(Named & { desc: string; url: string })[]>('/members/me/boards', {
    fields: 'name,closed,desc,url',
    filter: 'open',
  });
  let board: { id: string; url: string } | undefined = boards.find((b) => b.desc?.startsWith(ABOUT));
  if (!board) {
    try {
      board = await api.post<{ id: string; url: string }>('/boards/', {
        name: 'Quests',
        desc: ABOUT,
        idOrganization: workspace ?? undefined,
        defaultLists: false,
        defaultLabels: false,
        prefs_permissionLevel: 'private',
      });
    } catch (error) {
      if (!(error instanceof Refused)) throw error;
      // The user may have been asked to make it themselves.
      board = named(boards, 'Quests') as { id: string; url: string } | undefined;
      if (!board) throw new BoardNeeded(`${plain(error.message)} (${error.status})`);
    }
  }
  return {
    version: 1,
    boardId: board.id,
    boardUrl: board.url,
    lists: { main: '', side: '' },
    trackedLabel: '',
    links: {},
    fresh: {},
    base: emptyDoc,
  };
}

async function getAll<T extends { id: string }>(api: Api, path: string, params: Record<string, string>): Promise<T[]> {
  const all = new Map<string, T>();
  for (let before: string | undefined; ;) {
    const page = await api.get<T[]>(path, { ...params, limit: PAGE, before });
    const size = all.size;
    page.forEach((x) => all.set(x.id, x));
    if (page.length < PAGE || all.size === size) return [...all.values()];
    // A second later than the oldest, so nothing made in the same second is skipped. Repeats are harmless.
    const oldest = page.map((x) => madeAt(x.id)).sort()[0];
    before = new Date(Date.parse(oldest) + 1000).toISOString();
  }
}

/** Makes sure the lists and label exist, whatever has been done to the board. Returns the board's labels. */
async function checkBoard(api: Api, meta: Meta) {
  let board: Board;
  try {
    board = await api.get<Board>(`/boards/${meta.boardId}`, {
      fields: 'name,closed,url',
      lists: 'all',
      list_fields: 'name,closed',
      labels: 'all',
      label_fields: 'name,color',
      labels_limit: PAGE,
    });
  } catch (error) {
    if (error instanceof Refused) throw new BoardLost(error.message);
    throw error;
  }
  if (board.closed) throw new BoardLost('The board is closed');
  meta.boardUrl = board.url;

  for (const kind of ['main', 'side'] as const) {
    const known = board.lists.find((l) => l.id === meta.lists[kind]);
    if (known?.closed) await api.put(`/lists/${known.id}`, { closed: false });
    const list =
      known ??
      named(board.lists, LISTS[kind]) ??
      (await api.post<Named>('/lists', { name: LISTS[kind], idBoard: board.id, pos: 'bottom' }));
    meta.lists[kind] = list.id;
  }
  if (!board.labels.some((l) => l.id === meta.trackedLabel)) {
    const label =
      named(board.labels, TRACKED) ??
      (await api.post<Named>('/labels', { name: TRACKED, color: 'yellow', idBoard: board.id }));
    meta.trackedLabel = label.id;
  }
  return board.labels;
}

type Remote = { doc: Doc; cards: Map<string, Card>; labels: Label[] };

async function pull(api: Api, meta: Meta): Promise<Remote> {
  const labels = await checkBoard(api, meta);
  const cards = await getAll<Card>(api, `/boards/${meta.boardId}/cards`, {
    filter: 'all',
    checklists: 'all',
  });
  // Without checklists every objective would look deleted, so stop rather than guess.
  if (cards.some((c) => !c.checklists)) throw new Unreachable('Incomplete answer from Trello');
  const comments = await getAll<CommentAction>(api, `/boards/${meta.boardId}/actions`, { filter: 'commentCard' });

  const here = new Map(Object.entries(meta.links).map(([ours, theirs]) => [theirs, ours]));
  const ours = (id: string) => here.get(id) ?? id;
  const kindOf = (card: Card) => (['main', 'side'] as const).find((kind) => meta.lists[kind] === card.idList);

  const known = new Map(meta.base.quests.map((q) => [q.id, q.region]));
  /** A card can carry several labels. The region we knew about stays, as long as its label does. */
  const regionOf = (card: Card) => {
    const names = labels
      .filter((l) => card.idLabels.includes(l.id) && l.name.trim() && !isReserved(l.name))
      .map((l) => l.name.trim());
    const before = known.get(ours(card.id));
    return before && names.includes(before) ? before : names[0];
  };

  const found = new Map<string, Card>();
  const quests: DocQuest[] = [];
  for (const card of cards.sort(byPos)) {
    const kind = kindOf(card);
    // Cards in other lists aren't quests.
    if (!kind) continue;
    found.set(ours(card.id), card);
    quests.push({
      id: ours(card.id),
      title: card.name,
      kind,
      region: regionOf(card),
      description: card.desc?.trim() || undefined,
      abandoned: card.closed,
      completedAt: card.dueComplete ? (card.dateCompleted ?? card.dateLastActivity) : null,
      createdAt: madeAt(card.id),
      objectives: checkItems(card).map((item) => ({
        id: ours(item.id),
        text: item.name,
        done: item.state === 'complete',
      })),
      comments: comments
        .filter((c) => c.data.card?.id === card.id)
        .sort((a, b) => a.date.localeCompare(b.date))
        .map((c) => ({
          id: ours(c.id),
          text: c.data.text,
          createdAt: c.date,
          ...(c.data.dateLastEdited && { editedAt: c.data.dateLastEdited }),
        })),
    });
  }

  await doubtMissing(api, meta, cards, quests);
  const trackedCard = [...found].find(([, card]) => card.idLabels.includes(meta.trackedLabel) && !card.closed);
  return { doc: { quests, trackedId: trackedCard?.[0] ?? null }, cards: found, labels };
}

const checkItems = (card: Card) =>
  [...(card.checklists ?? [])].sort(byPos).flatMap((list) => [...list.checkItems].sort(byPos));

/**
 * Something we knew about that isn't in the answer looks deleted, and would be removed here.
 * Before believing that, allow for a read that hasn't caught up.
 */
async function doubtMissing(api: Api, meta: Meta, cards: Card[], quests: DocQuest[]) {
  const theirs = (id: string) => meta.links[id] ?? id;
  const justMade = (id: string) => Date.now() - (meta.fresh[theirs(id)] ?? 0) < FRESH;
  const listed = new Set(cards.map((c) => c.id));

  for (const known of meta.base.quests) {
    const quest = quests.find((q) => q.id === known.id);
    if (quest) {
      for (const part of ['objectives', 'comments'] as const) {
        const list = quest[part] as { id: string }[];
        for (const item of known[part]) {
          if (justMade(item.id) && !list.some((x) => x.id === item.id)) list.push(item);
        }
      }
    } else if (!listed.has(theirs(known.id))) {
      try {
        const card = await api.get<Card>(`/cards/${theirs(known.id)}`, { fields: 'idBoard' });
        if (card.idBoard === meta.boardId) quests.push(known);
      } catch (error) {
        if (!(error instanceof Refused && error.status === 404)) throw error;
      }
    }
  }
}

/** Positions that sort `items` as given while moving as few of them as possible. One without a position always moves. */
export function newPositions(items: { id: string; pos: number | null }[]): Map<string, number> {
  // Longest run already in the right order stays put.
  const best: number[] = [];
  const previous: number[] = [];
  items.forEach(({ pos }, i) => {
    best[i] = pos === null ? 0 : 1;
    previous[i] = -1;
    if (pos === null) return;
    for (let j = 0; j < i; j++) {
      const before = items[j].pos;
      if (before !== null && before < pos && best[j] + 1 > best[i]) {
        best[i] = best[j] + 1;
        previous[i] = j;
      }
    }
  });
  const stay = new Set<number>();
  const longest = Math.max(0, ...best);
  for (let i = longest ? best.indexOf(longest) : -1; i >= 0; i = previous[i]) stay.add(i);

  const moved = new Map<string, number>();
  let last = 0;
  items.forEach((item, i) => {
    if (stay.has(i)) {
      last = item.pos!;
      return;
    }
    const nextStay = items.findIndex((_, j) => j > i && stay.has(j));
    last = nextStay < 0 ? last + 65536 : (last + items[nextStay].pos!) / 2;
    moved.set(item.id, last);
  });
  return moved;
}

/** Brings Trello in line with `goal`. Returns how many changes Trello refused. */
async function push(api: Api, meta: Meta, remote: Remote, goal: Doc, save: () => Promise<void>) {
  let refused = 0;
  const attempt = async (work: () => Promise<unknown>) => {
    try {
      await work();
    } catch (error) {
      if (!(error instanceof Refused)) throw error;
      refused++;
    }
  };
  const theirs = (id: string) => meta.links[id] ?? id;
  // Remembered straight away, so an interruption can't lead to a second copy.
  const link = async (id: string, trelloId: string) => {
    meta.links[id] = trelloId;
    meta.fresh[trelloId] = Date.now();
    await save();
  };

  const placed = new Map(remote.cards);
  for (const quest of goal.quests) {
    const before = remote.doc.quests.find((q) => q.id === quest.id);
    let card = remote.cards.get(quest.id);
    await attempt(async () => {
      if (!card && before) return;
      if (!card) {
        card = await api.post<Card>('/cards', {
          idList: meta.lists[quest.kind],
          name: quest.title,
          desc: quest.description,
          pos: 'bottom',
          dueComplete: !!quest.completedAt,
        });
        card.checklists = [];
        placed.set(quest.id, card);
        await link(quest.id, card.id);
      }
      await pushObjectives(card, quest, before);
      await pushComments(card, quest, before);
      await pushRegion(card, quest, before);

      const changes = {
        name: before && before.title !== quest.title ? quest.title : undefined,
        desc:
          before && (before.description ?? '') !== (quest.description ?? '') ? (quest.description ?? '') : undefined,
        idList: before && before.kind !== quest.kind ? meta.lists[quest.kind] : undefined,
        dueComplete: before && !!before.completedAt !== !!quest.completedAt ? !!quest.completedAt : undefined,
        closed: (before?.abandoned ?? false) !== quest.abandoned ? quest.abandoned : undefined,
      };
      if (Object.values(changes).some((v) => v !== undefined)) await api.put(`/cards/${card.id}`, changes);
    });
  }

  for (const kind of ['main', 'side'] as const) {
    const inOrder = goal.quests.flatMap((quest) => {
      const card = placed.get(quest.id);
      if (!card || quest.kind !== kind || quest.abandoned) return [];
      return [{ id: card.id, pos: card.idList === meta.lists[kind] ? card.pos : null }];
    });
    for (const [id, pos] of newPositions(inOrder)) await attempt(() => api.put(`/cards/${id}`, { pos }));
  }

  for (const [id, card] of remote.cards) {
    if (id !== goal.trackedId && card.idLabels.includes(meta.trackedLabel)) {
      await attempt(() => api.delete(`/cards/${card.id}/idLabels/${meta.trackedLabel}`));
    }
  }
  const { trackedId } = goal;
  if (trackedId && !remote.cards.get(trackedId)?.idLabels.includes(meta.trackedLabel)) {
    await attempt(() => api.post(`/cards/${theirs(trackedId)}/idLabels`, { value: meta.trackedLabel }));
  }
  return refused;

  async function pushRegion(card: Card, quest: DocQuest, before?: DocQuest) {
    const region = quest.region ?? '';
    const old = before?.region ?? '';
    if (region === old) return;
    let label = region ? named(remote.labels, region) : undefined;
    await attempt(async () => {
      if (region && !label) {
        label = await api.post<Label>('/labels', {
          name: region,
          color: nextColor(remote.labels),
          idBoard: meta.boardId,
        });
        remote.labels.push(label);
      } else if (label && label.name !== region) {
        // Only the capitals differ.
        await api.put(`/labels/${label.id}`, { name: region });
        label.name = region;
      }
      // The new one goes on first, so an interruption never leaves the card without either.
      if (label && !card.idLabels?.includes(label.id)) {
        await api.post(`/cards/${card.id}/idLabels`, { value: label.id });
      }
      const gone = remote.labels.filter(
        (l) => l !== label && l.name.trim() === old && card.idLabels?.includes(l.id) && !isReserved(l.name),
      );
      for (const { id } of old ? gone : []) await api.delete(`/cards/${card.id}/idLabels/${id}`);
    });
  }

  async function pushObjectives(card: Card, quest: DocQuest, before?: DocQuest) {
    const lists = [...(card.checklists ?? [])].sort(byPos);
    const places = new Map(lists.flatMap((l) => l.checkItems.map((item) => [item.id, { list: l.id, pos: item.pos }])));

    for (const gone of before?.objectives.filter((o) => !quest.objectives.some((x) => x.id === o.id)) ?? []) {
      const place = places.get(theirs(gone.id));
      if (place) await attempt(() => api.delete(`/checklists/${place.list}/checkItems/${theirs(gone.id)}`));
    }
    if (!quest.objectives.length) return;

    let listId = lists[0]?.id;
    for (const objective of quest.objectives) {
      const old = before?.objectives.find((o) => o.id === objective.id);
      if (!old) {
        await attempt(async () => {
          listId ??= (await api.post<Checklist>('/checklists', { idCard: card.id, name: 'Objectives' })).id;
          const item = await api.post<CheckItem>(`/checklists/${listId}/checkItems`, {
            name: objective.text,
            checked: objective.done,
            pos: 'bottom',
          });
          places.set(item.id, { list: listId, pos: item.pos });
          await link(objective.id, item.id);
        });
      } else if (old.text !== objective.text || old.done !== objective.done) {
        await attempt(() =>
          api.put(`/cards/${card.id}/checkItem/${theirs(objective.id)}`, {
            name: old.text !== objective.text ? objective.text : undefined,
            state: old.done !== objective.done ? (objective.done ? 'complete' : 'incomplete') : undefined,
          }),
        );
      }
    }

    const placed = quest.objectives.flatMap((o) => {
      const place = places.get(theirs(o.id));
      return place ? [{ id: theirs(o.id), ...place }] : [];
    });
    // Someone may have split the items over several checklists. Reordering only then brings them together.
    const together = placed.every((p) => p.list === placed[0].list);
    const current = [...placed].sort(
      (a, b) => lists.findIndex((l) => l.id === a.list) - lists.findIndex((l) => l.id === b.list) || byPos(a, b),
    );
    if (current.every((p, i) => p.id === placed[i].id)) return;
    const moves = together ? newPositions(placed) : new Map(placed.map((p, i) => [p.id, (i + 1) * 65536]));
    for (const [id, pos] of moves) {
      await attempt(() =>
        api.put(`/cards/${card.id}/checkItem/${id}`, { pos, idChecklist: together ? undefined : listId }),
      );
    }
  }

  async function pushComments(card: Card, quest: DocQuest, before?: DocQuest) {
    for (const gone of before?.comments.filter((c) => !quest.comments.some((x) => x.id === c.id)) ?? []) {
      await attempt(() => api.delete(`/cards/${card.id}/actions/${theirs(gone.id)}/comments`));
    }
    for (const comment of quest.comments) {
      const old = before?.comments.find((c) => c.id === comment.id);
      if (!old) {
        await attempt(async () => {
          const made = await api.post<CommentAction>(`/cards/${card.id}/actions/comments`, { text: comment.text });
          comment.createdAt = made.date;
          await link(comment.id, made.id);
        });
      } else if (old.text !== comment.text) {
        await attempt(() =>
          api.put(`/cards/${card.id}/actions/${theirs(comment.id)}/comments`, { text: comment.text }),
        );
      }
    }
  }
}

/**
 * One full round: read Trello, combine it with what is here, write back the difference.
 * `meta` is updated as it goes, and only calls the round complete if every change was accepted.
 * `keep` stores the result here. It goes first: a round that is on record but whose result got lost would look like
 * the user had undone all of it.
 */
export async function sync(
  api: Api,
  meta: Meta,
  mine: Doc,
  save: () => Promise<void>,
  keep: (doc: Doc) => Promise<void>,
) {
  const remote = await pull(api, meta);
  const goal: Doc = structuredCopy(merge(meta.base, mine, remote.doc));
  const refused = await push(api, meta, remote, goal, save);
  await keep(goal);
  if (!refused) meta.base = structuredCopy(goal);
  for (const [id, time] of Object.entries(meta.fresh)) if (Date.now() - time > FRESH) delete meta.fresh[id];
  await save();
  return { doc: goal, refused };
}

const structuredCopy = <T>(value: T): T => JSON.parse(JSON.stringify(value));
