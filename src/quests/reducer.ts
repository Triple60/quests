import { newId, Quest, QuestDraft, QuestState } from './types';

export type Action =
  | { type: 'replace'; state: QuestState }
  | { type: 'add'; id: string; draft: QuestDraft }
  | { type: 'edit'; id: string; draft: QuestDraft }
  | { type: 'notes'; id: string; notes: string }
  | { type: 'toggleObjective'; id: string; objectiveId: string }
  | { type: 'addObjective'; id: string; text: string }
  | { type: 'complete'; id: string }
  | { type: 'reopen'; id: string; track?: boolean }
  | { type: 'restore'; quest: Quest; index: number; track: boolean }
  | { type: 'remove'; id: string }
  | { type: 'track'; id: string | null }
  | { type: 'removeSamples' };

const update = (state: QuestState, id: string, change: (q: Quest) => Quest): QuestState => ({
  ...state,
  quests: state.quests.map((q) => (q.id === id ? change(q) : q)),
});

const keep = (state: QuestState, test: (q: Quest) => boolean): QuestState => {
  const quests = state.quests.filter(test);
  const tracked = quests.some((q) => q.id === state.trackedId);
  return { ...state, quests, trackedId: tracked ? state.trackedId : null };
};

export function reducer(state: QuestState, action: Action): QuestState {
  switch (action.type) {
    case 'replace':
      return action.state;
    case 'add':
      return {
        ...state,
        quests: [
          ...state.quests,
          { ...action.draft, id: action.id, notes: '', completedAt: null, createdAt: new Date().toISOString() },
        ],
      };
    case 'edit':
      // An edited sample is the user's own quest from then on.
      return update(state, action.id, (q) => ({ ...q, ...action.draft, sample: false }));
    case 'notes':
      return update(state, action.id, (q) => ({ ...q, notes: action.notes }));
    case 'toggleObjective':
      return update(state, action.id, (q) => ({
        ...q,
        objectives: q.objectives.map((o) => (o.id === action.objectiveId ? { ...o, done: !o.done } : o)),
      }));
    case 'addObjective':
      return update(state, action.id, (q) => ({
        ...q,
        objectives: [...q.objectives, { id: newId(), text: action.text, done: false }],
      }));
    case 'complete':
      return {
        ...update(state, action.id, (q) => ({ ...q, completedAt: new Date().toISOString() })),
        trackedId: state.trackedId === action.id ? null : state.trackedId,
      };
    case 'reopen':
      return {
        ...update(state, action.id, (q) => ({ ...q, completedAt: null })),
        trackedId: action.track ? action.id : state.trackedId,
      };
    case 'restore': {
      const quests = [...state.quests];
      quests.splice(action.index, 0, action.quest);
      return { ...state, quests, trackedId: action.track ? action.quest.id : state.trackedId };
    }
    case 'remove':
      return keep(state, (q) => q.id !== action.id);
    case 'track':
      return { ...state, trackedId: action.id };
    case 'removeSamples':
      return keep(state, (q) => !q.sample);
  }
}
