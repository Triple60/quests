import { applyDoc, Doc, merge, toDoc } from '@/trello/merge';

import { Comment, newId, Objective, otherKind, Quest, QuestKind, QuestState } from './types';

export type Action =
  | { type: 'replace'; state: QuestState }
  | { type: 'add'; id: string; kind: QuestKind; title: string }
  | { type: 'rename'; id: string; title: string }
  /** An empty region clears it. */
  | { type: 'setRegion'; id: string; region: string }
  /** An empty description clears it. */
  | { type: 'describe'; id: string; description: string }
  | { type: 'addComment'; id: string; text: string }
  | { type: 'editComment'; id: string; commentId: string; text: string }
  | { type: 'removeComment'; id: string; commentId: string }
  | { type: 'restoreComment'; id: string; comment: Comment; index: number }
  | { type: 'move'; id: string }
  | { type: 'addObjective'; id: string; text: string }
  | { type: 'editObjective'; id: string; objectiveId: string; text: string }
  | { type: 'toggleObjective'; id: string; objectiveId: string }
  | { type: 'shiftObjective'; id: string; objectiveId: string; by: 1 | -1 }
  | { type: 'placeObjective'; id: string; objectiveId: string; index: number }
  | { type: 'removeObjective'; id: string; objectiveId: string }
  | { type: 'restoreObjective'; id: string; objective: Objective; index: number }
  | { type: 'complete'; id: string }
  | { type: 'reopen'; id: string; track?: boolean }
  | { type: 'abandon'; id: string }
  | { type: 'restore'; id: string; index?: number; track?: boolean }
  /** Puts these quests in this order, in the places they already take up. */
  | { type: 'arrange'; order: string[] }
  | { type: 'track'; id: string | null }
  | { type: 'hideCompleted'; hide: boolean }
  /** Trello went from `before` to `after` while the user may have carried on. */
  | { type: 'synced'; before: Doc; after: Doc }
  | { type: 'removeSamples' };

const update = (state: QuestState, id: string, change: (q: Quest) => Partial<Quest>): QuestState => ({
  ...state,
  quests: state.quests.map((q) => (q.id === id ? { ...q, ...change(q) } : q)),
});

/** Changing a sample's words makes it the user's own quest. */
const own = { sample: false };

const keep = (state: QuestState, test: (q: Quest) => boolean): QuestState => {
  const quests = state.quests.filter(test);
  const tracked = quests.some((q) => q.id === state.trackedId);
  return { ...state, quests, trackedId: tracked ? state.trackedId : null };
};

const inserted = <T>(list: T[], index: number, item: T) => [...list.slice(0, index), item, ...list.slice(index)];

export function reducer(state: QuestState, action: Action): QuestState {
  switch (action.type) {
    case 'replace':
      return action.state;
    case 'add': {
      const quest: Quest = {
        id: action.id,
        kind: action.kind,
        title: action.title,
        comments: [],
        objectives: [],
        completedAt: null,
        createdAt: new Date().toISOString(),
      };
      return { ...state, quests: [...state.quests, quest] };
    }
    case 'rename':
      return update(state, action.id, () => ({ title: action.title, ...own }));
    case 'setRegion':
      return update(state, action.id, () => ({ region: action.region || undefined, ...own }));
    case 'describe':
      return update(state, action.id, () => ({ description: action.description || undefined, ...own }));
    case 'addComment':
      return update(state, action.id, (q) => ({
        comments: [...q.comments, { id: newId(), text: action.text, createdAt: new Date().toISOString() }],
        ...own,
      }));
    case 'editComment':
      return update(state, action.id, (q) => ({
        comments: q.comments.map((c) =>
          c.id === action.commentId ? { ...c, text: action.text, editedAt: new Date().toISOString() } : c,
        ),
        ...own,
      }));
    case 'removeComment':
      return update(state, action.id, (q) => ({ comments: q.comments.filter((c) => c.id !== action.commentId) }));
    case 'restoreComment':
      return update(state, action.id, (q) => ({ comments: inserted(q.comments, action.index, action.comment) }));
    case 'move':
      return update(state, action.id, (q) => ({ kind: otherKind(q.kind) }));
    case 'addObjective':
      return update(state, action.id, (q) => ({
        objectives: [...q.objectives, { id: newId(), text: action.text, done: false }],
        ...own,
      }));
    case 'editObjective':
      return update(state, action.id, (q) => ({
        objectives: q.objectives.map((o) => (o.id === action.objectiveId ? { ...o, text: action.text } : o)),
        ...own,
      }));
    case 'toggleObjective':
      return update(state, action.id, (q) => ({
        objectives: q.objectives.map((o) => (o.id === action.objectiveId ? { ...o, done: !o.done } : o)),
      }));
    case 'shiftObjective':
      return update(state, action.id, (q) => {
        const i = q.objectives.findIndex((o) => o.id === action.objectiveId);
        const to = i + action.by;
        if (i < 0 || to < 0 || to >= q.objectives.length) return {};
        const objectives = [...q.objectives];
        [objectives[to], objectives[i]] = [objectives[i], objectives[to]];
        return { objectives };
      });
    case 'placeObjective':
      return update(state, action.id, (q) => {
        const objective = q.objectives.find((o) => o.id === action.objectiveId);
        if (!objective) return {};
        return {
          objectives: inserted(
            q.objectives.filter((o) => o !== objective),
            action.index,
            objective,
          ),
        };
      });
    case 'removeObjective':
      return update(state, action.id, (q) => ({
        objectives: q.objectives.filter((o) => o.id !== action.objectiveId),
      }));
    case 'restoreObjective':
      return update(state, action.id, (q) => ({ objectives: inserted(q.objectives, action.index, action.objective) }));
    case 'complete':
      return {
        ...update(state, action.id, () => ({ completedAt: new Date().toISOString() })),
        trackedId: state.trackedId === action.id ? null : state.trackedId,
      };
    case 'reopen':
      return {
        ...update(state, action.id, () => ({ completedAt: null })),
        trackedId: action.track ? action.id : state.trackedId,
      };
    case 'abandon':
      return {
        ...keep(state, (q) => q.id !== action.id),
        abandoned: [...state.quests.filter((q) => q.id === action.id), ...(state.abandoned ?? [])],
      };
    case 'restore': {
      const quest = state.abandoned?.find((q) => q.id === action.id);
      if (!quest) return state;
      return {
        ...state,
        abandoned: state.abandoned?.filter((q) => q !== quest),
        quests: inserted(state.quests, action.index ?? state.quests.length, quest),
        trackedId: action.track ? quest.id : state.trackedId,
      };
    }
    case 'arrange': {
      const order = action.order.flatMap((id) => state.quests.find((q) => q.id === id) ?? []);
      const moving = new Set(order);
      return { ...state, quests: state.quests.map((q) => (moving.has(q) ? order.shift()! : q)) };
    }
    case 'track':
      return { ...state, trackedId: action.id };
    case 'synced':
      return applyDoc(state, merge(action.before, toDoc(state), action.after));
    case 'hideCompleted':
      return { ...state, hideCompleted: action.hide };
    case 'removeSamples':
      return { ...keep(state, (q) => !q.sample), abandoned: state.abandoned?.filter((q) => !q.sample) };
  }
}
