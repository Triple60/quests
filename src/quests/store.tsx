import React, { createContext, useCallback, useContext, useEffect, useMemo, useReducer, useRef, useState } from 'react';
import { Platform } from 'react-native';

import { Action, reducer } from './reducer';
import { sampleState } from './sample';
import { load, parseState, save, STORAGE_KEY } from './storage';
import { inTab, newId, Quest, QuestDraft, QuestState, Tab } from './types';

type Notice = { message: string; undo: Action } | null;

type Store = QuestState & {
  ready: boolean;
  saveFailed: boolean;
  tab: Tab;
  setTab: (tab: Tab) => void;
  /** Quests in the open tab, tracked quest first. */
  visible: Quest[];
  selected: Quest | undefined;
  select: (id: string) => void;
  dispatch: (action: Action) => void;
  add: (draft: QuestDraft) => string;
  complete: (quest: Quest) => void;
  remove: (quest: Quest) => void;
  notice: Notice;
  undo: () => void;
  dismissNotice: () => void;
};

const Context = createContext<Store | null>(null);

export function QuestProvider({ children }: { children: React.ReactNode }) {
  const [state, dispatch] = useReducer(reducer, sampleState);
  const [ready, setReady] = useState(false);
  const [saveFailed, setSaveFailed] = useState(false);
  const [tab, setTab] = useState<Tab>('main');
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [notice, setNotice] = useState<Notice>(null);
  const lastSaved = useRef<QuestState | null>(null);

  useEffect(() => {
    load()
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

  const visible = useMemo(() => {
    const list = state.quests.filter((q) => inTab(q, tab));
    if (tab === 'completed') return list.sort((a, b) => b.completedAt!.localeCompare(a.completedAt!));
    return list.sort((a, b) => Number(b.id === state.trackedId) - Number(a.id === state.trackedId));
  }, [state, tab]);

  const selected = visible.find((q) => q.id === selectedId) ?? visible[0];

  const select = useCallback(
    (id: string) => {
      const quest = state.quests.find((q) => q.id === id);
      if (quest) setTab(quest.completedAt ? 'completed' : quest.kind);
      setSelectedId(id);
    },
    [state.quests],
  );

  const value: Store = {
    ...state,
    ready,
    saveFailed,
    tab,
    setTab,
    visible,
    selected,
    select,
    dispatch,
    add: (draft) => {
      const id = newId();
      dispatch({ type: 'add', id, draft });
      setTab(draft.kind);
      setSelectedId(id);
      return id;
    },
    complete: (quest) => {
      setNotice({
        message: `Quest complete: ${quest.title}`,
        undo: { type: 'reopen', id: quest.id, track: state.trackedId === quest.id },
      });
      dispatch({ type: 'complete', id: quest.id });
    },
    remove: (quest) => {
      setNotice({
        message: `Deleted: ${quest.title}`,
        undo: {
          type: 'restore',
          quest,
          index: state.quests.findIndex((q) => q.id === quest.id),
          track: state.trackedId === quest.id,
        },
      });
      dispatch({ type: 'remove', id: quest.id });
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
