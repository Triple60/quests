import React, { createContext, useContext, useEffect, useMemo, useReducer, useRef, useState } from 'react';
import { Platform } from 'react-native';

import { takeOver } from '@/trello/closed';
import { isReserved } from '@/trello/labels';

import { Action, reducer } from './reducer';
import { sampleState } from './sample';
import { Result, searchQuests } from './search';
import { load, parseState, save, STORAGE_KEY } from './storage';
import { Comment, newId, Objective, otherKind, Quest, QuestKind, QuestState } from './types';

type Notice = { message: string; undo: Action } | null;

/** The one thing being typed in or confirmed, if any. */
export type Editing =
  | { at: 'newQuest' | 'title' | 'region' | 'description' | 'newObjective' | 'newComment' | 'abandon' }
  | { at: 'objective' | 'comment'; id: string }
  | null;

type Search = { query: string; index: number } | null;

type Store = QuestState & {
  ready: boolean;
  saveFailed: boolean;
  dispatch: (action: Action) => void;

  tab: QuestKind;
  setTab: (tab: QuestKind) => void;
  /** Quests in the open tab: tracked first, then open, then completed. */
  visible: Quest[];
  completedCount: number;
  /** The quests in the open tab whose order is up to the user: open, and not tracked. */
  movable: Quest[];
  placeQuest: (id: string, index: number) => void;
  /** Every region in use, most used first. */
  regions: string[];
  selected: Quest | undefined;
  select: (quest: Quest) => void;

  /** Set while searching. Moving through results previews them. */
  search: Search;
  setSearch: (search: Search) => void;
  results: Result[];
  stepResult: (by: 1 | -1) => void;

  editing: Editing;
  edit: (editing: Editing) => void;
  /** Stops editing, unless something else is already being edited. */
  stopEditing: (at: NonNullable<Editing>['at'], id?: string) => void;

  add: (title: string) => Quest;
  setRegion: (quest: Quest, region: string) => void;
  complete: (quest: Quest) => void;
  reopen: (quest: Quest) => void;
  move: (quest: Quest) => void;
  abandon: (quest: Quest) => void;
  restore: (quest: Quest) => void;
  removeObjective: (quest: Quest, objective: Objective) => void;
  removeComment: (quest: Quest, comment: Comment) => void;

  notice: Notice;
  undo: () => void;
  dismissNotice: () => void;
};

const Context = createContext<Store | null>(null);

export function QuestProvider({ children }: { children: React.ReactNode }) {
  const [state, dispatch] = useReducer(reducer, sampleState);
  const [ready, setReady] = useState(false);
  const [saveFailed, setSaveFailed] = useState(false);
  const [tab, setTab] = useState<QuestKind>('main');
  const [selectedIds, setSelectedIds] = useState<Partial<Record<QuestKind, string>>>({});
  const [editing, setEditing] = useState<Editing>(null);
  const [search, setSearch] = useState<Search>(null);
  const [notice, setNotice] = useState<Notice>(null);
  const lastSaved = useRef<QuestState | null>(null);

  useEffect(() => {
    takeOver()
      .then(load)
      .then((saved) => {
        if (saved) {
          lastSaved.current = saved;
          dispatch({ type: 'replace', state: saved });
        }
      })
      .catch(() => setSaveFailed(true))
      .finally(() => setReady(true));
  }, []);

  useEffect(() => {
    if (!ready || lastSaved.current === state) return;
    lastSaved.current = state;
    save(state).then(
      () => setSaveFailed(false),
      () => setSaveFailed(true),
    );
  }, [ready, state]);

  // Keep two open browser tabs in step.
  useEffect(() => {
    if (Platform.OS !== 'web') return;
    const onStorage = (event: StorageEvent) => {
      const next = event.key === STORAGE_KEY && event.newValue ? parseState(event.newValue) : null;
      if (!next) return;
      lastSaved.current = next;
      dispatch({ type: 'replace', state: next });
    };
    window.addEventListener('storage', onStorage);
    return () => window.removeEventListener('storage', onStorage);
  }, []);

  useEffect(() => {
    if (!notice) return;
    const timer = setTimeout(() => setNotice(null), 7000);
    return () => clearTimeout(timer);
  }, [notice]);

  const selectedId = selectedIds[tab];
  const movable = useMemo(
    () => state.quests.filter((q) => q.kind === tab && !q.completedAt && q.id !== state.trackedId),
    [state, tab],
  );
  const { visible, completedCount } = useMemo(() => {
    const inTab = state.quests.filter((q) => q.kind === tab);
    const tracked = (q: Quest) => Number(q.id === state.trackedId);
    const open = inTab.filter((q) => !q.completedAt).sort((a, b) => tracked(b) - tracked(a));
    const completed = inTab.filter((q) => q.completedAt).sort((a, b) => b.completedAt!.localeCompare(a.completedAt!));
    // The open quest stays put when it is completed, even while others are hidden.
    const shown = state.hideCompleted ? completed.filter((q) => q.id === selectedId) : completed;
    return { visible: [...open, ...shown], completedCount: completed.length };
  }, [state, tab, selectedId]);

  const regions = useMemo(() => {
    const counts = new Map<string, number>();
    for (const { region } of [...state.quests, ...(state.abandoned ?? [])]) {
      if (region) counts.set(region, (counts.get(region) ?? 0) + 1);
    }
    return [...counts].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0])).map(([region]) => region);
  }, [state.quests, state.abandoned]);

  const query = search?.query ?? '';
  const results = useMemo(() => searchQuests(state.quests, query), [state.quests, query]);
  const selected =
    results[Math.min(search?.index ?? 0, results.length - 1)]?.quest ??
    visible.find((q) => q.id === selectedId) ??
    visible[0];
  const remember = (kind: QuestKind, id: string) => setSelectedIds((all) => ({ ...all, [kind]: id }));

  const value: Store = {
    ...state,
    ready,
    saveFailed,
    dispatch,
    tab,
    setTab: (next) => {
      setTab(next);
      setEditing(null);
    },
    visible,
    completedCount,
    movable,
    placeQuest: (id, index) => {
      const order = movable.map((q) => q.id).filter((other) => other !== id);
      order.splice(index, 0, id);
      dispatch({ type: 'arrange', order });
    },
    regions,
    selected,
    select: (quest) => {
      setTab(quest.kind);
      remember(quest.kind, quest.id);
      setEditing(null);
    },
    search,
    setSearch: (next) => {
      setSearch(next);
      setEditing(null);
    },
    results,
    stepResult: (by) =>
      search && setSearch({ ...search, index: Math.max(0, Math.min(results.length - 1, search.index + by)) }),
    editing,
    edit: setEditing,
    stopEditing: (at, id) => setEditing((now) => (now?.at === at && (!('id' in now) || now.id === id) ? null : now)),
    add: (title) => {
      const id = newId();
      dispatch({ type: 'add', id, kind: tab, title });
      remember(tab, id);
      return { id, title, kind: tab, comments: [], objectives: [], completedAt: null, createdAt: '' };
    },
    setRegion: (quest, text) => {
      const region = text.replace(/\s+/g, ' ').trim();
      if (isReserved(region)) return;
      // "home" joins an existing "Home".
      const same = [...state.quests, ...(state.abandoned ?? [])].find(
        (q) => q.id !== quest.id && q.region?.toLowerCase() === region.toLowerCase(),
      );
      dispatch({ type: 'setRegion', id: quest.id, region: same?.region ?? region });
    },
    complete: (quest) => {
      remember(quest.kind, quest.id);
      setNotice({
        message: `Quest complete: ${quest.title}`,
        undo: { type: 'reopen', id: quest.id, track: state.trackedId === quest.id },
      });
      dispatch({ type: 'complete', id: quest.id });
    },
    reopen: (quest) => {
      remember(quest.kind, quest.id);
      dispatch({ type: 'reopen', id: quest.id });
    },
    move: (quest) => {
      const kind = otherKind(quest.kind);
      dispatch({ type: 'move', id: quest.id });
      remember(kind, quest.id);
      setTab(kind);
    },
    abandon: (quest) => {
      setNotice({
        message: `Quest abandoned: ${quest.title}`,
        undo: {
          type: 'restore',
          id: quest.id,
          index: state.quests.findIndex((q) => q.id === quest.id),
          track: state.trackedId === quest.id,
        },
      });
      setEditing(null);
      dispatch({ type: 'abandon', id: quest.id });
    },
    restore: (quest) => {
      setNotice({ message: `Quest restored: ${quest.title}`, undo: { type: 'abandon', id: quest.id } });
      dispatch({ type: 'restore', id: quest.id });
      remember(quest.kind, quest.id);
      setTab(quest.kind);
    },
    removeObjective: (quest, objective) => {
      setNotice({
        message: `Objective deleted: ${objective.text}`,
        undo: { type: 'restoreObjective', id: quest.id, objective, index: quest.objectives.indexOf(objective) },
      });
      setEditing(null);
      dispatch({ type: 'removeObjective', id: quest.id, objectiveId: objective.id });
    },
    removeComment: (quest, comment) => {
      setNotice({
        message: 'Log entry deleted',
        undo: { type: 'restoreComment', id: quest.id, comment, index: quest.comments.indexOf(comment) },
      });
      setEditing(null);
      dispatch({ type: 'removeComment', id: quest.id, commentId: comment.id });
    },
    notice,
    undo: () => {
      if (notice) dispatch(notice.undo);
      setNotice(null);
    },
    dismissNotice: () => setNotice(null),
  };

  return <Context.Provider value={value}>{children}</Context.Provider>;
}

export function useQuests() {
  const store = useContext(Context);
  if (!store) throw new Error('useQuests must be used inside QuestProvider');
  return store;
}
