import AsyncStorage from '@react-native-async-storage/async-storage';
import { createContext, ReactNode, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';

import { load } from '@/quests/storage';
import { useQuests } from '@/quests/store';
import { newId, QuestState } from '@/quests/types';

import { createApi, SignedOut, Unreachable } from './api';
import {
  completeLogin,
  connect,
  credentials,
  forgetLogin,
  isLoggedIn,
  loginId,
  retireLegacyLogin,
  usesLegacyLogin,
  wasSignedOut,
} from './auth';
import { trelloAvailable } from './config';
import { Doc, sameDoc, toDoc } from './merge';
import { BoardLost, BoardNeeded, Meta, setUp, sync } from './sync';

type Status =
  | 'off'
  | 'syncing'
  | 'synced'
  | 'offline'
  /** Trello no longer accepts our login. */
  | 'signedOut'
  /** The board is closed, deleted or out of reach. */
  | 'lost'
  /** We may not create a board, so the user has to. */
  | 'boardless'
  /** Some changes were turned down; they'll be tried again. */
  | 'refused'
  | 'failed';

export type Health =
  /** Not set up in this copy of the app. */
  | 'none'
  | 'off'
  | 'good'
  /** Can't sync for now. Changes are waiting. */
  | 'waiting'
  /** Needs the user to do something, or has been failing for a while. */
  | 'trouble';

type Trello = {
  available: boolean;
  connected: boolean;
  /** Using the older login, which can open every board. */
  legacy: boolean;
  status: Status;
  /** How the last attempt went. Unlike `status`, doesn't blink while the next one runs. */
  outcome: Exclude<Status, 'syncing'>;
  /** It has been failing for minutes even though the device is online. */
  stuck: boolean;
  health: Health;
  lastSynced: Date | null;
  boardUrl: string | null;
  connect: () => void;
  disconnect: () => Promise<void>;
  syncNow: () => void;
  /** Starts again with a new board, uploading everything here. */
  startOver: () => void;
};

const META = 'quests/trello';
const SETTLE = 1_200;
const EVERY = 60_000;
/** Lets another tab's changes arrive here before we build on them. */
const HANDOVER = 3_000;
/** A shorter hiccup isn't worth interrupting anyone for. */
const PATIENCE = 3 * 60_000;
const tabId = newId();

const Context = createContext<Trello | null>(null);

async function loadMeta(): Promise<Meta | null> {
  const raw = await AsyncStorage.getItem(META);
  try {
    const meta = raw && JSON.parse(raw);
    return meta?.version === 1 ? meta : null;
  } catch {
    return null;
  }
}

/** One tab at a time, so two can't upload the same quest. */
async function alone(work: () => Promise<void>) {
  if (!globalThis.navigator?.locks) return work();
  return navigator.locks.request('quests-trello', work);
}

export function TrelloProvider({ children }: { children: ReactNode }) {
  const quests = useQuests();
  const { ready, dispatch } = quests;
  const state: QuestState = useMemo(
    () => ({ version: 1, quests: quests.quests, abandoned: quests.abandoned, trackedId: quests.trackedId }),
    [quests.quests, quests.abandoned, quests.trackedId],
  );
  const latest = useRef(state);
  latest.current = state;

  const [connected, setConnected] = useState(false);
  const [legacy, setLegacy] = useState(false);
  const [syncing, setSyncing] = useState(false);
  const [outcome, setOutcome] = useState<Trello['outcome']>('off');
  const [stuck, setStuck] = useState(false);
  const failingSince = useRef<number | null>(null);
  const setStatus = useCallback((next: Status) => {
    setSyncing(next === 'syncing');
    if (next === 'syncing') return;
    setOutcome(next);
    const failing = next === 'offline' || next === 'failed';
    failingSince.current = failing ? (failingSince.current ?? Date.now()) : null;
    setStuck(failing && navigator.onLine && Date.now() - failingSince.current! >= PATIENCE);
  }, []);
  const [lastSynced, setLastSynced] = useState<Date | null>(null);
  const [boardUrl, setBoardUrl] = useState<string | null>(null);
  const base = useRef<Doc | null>(null);
  const running = useRef(false);
  const again = useRef(false);

  const run = useCallback(async () => {
    const login = trelloAvailable && isLoggedIn();
    setLegacy(trelloAvailable && usesLegacyLogin());
    if (!login) {
      setConnected(false);
      setStatus(trelloAvailable && wasSignedOut() ? 'signedOut' : 'off');
      return;
    }
    setConnected(true);
    if (running.current) {
      again.current = true;
      return;
    }
    running.current = true;
    try {
      await completeLogin();
      if (!isLoggedIn()) {
        setConnected(false);
        setStatus('off');
        return;
      }
      setLegacy(usesLegacyLogin());
      await alone(async () => {
        let meta = await loadMeta();
        const otherTab = !!meta?.writer && meta.writer !== tabId;
        setStatus('syncing');
        if (otherTab && Date.now() - (meta?.writtenAt ?? 0) < HANDOVER) {
          setTimeout(() => void run(), HANDOVER);
          return;
        }
        const api = createApi(credentials);
        const login = loginId();
        if (!meta) {
          meta = await setUp(api);
          // Examples have no place on a real board.
          dispatch({ type: 'removeSamples' });
        }
        const current = meta;
        const save = async () => {
          if (loginId() !== login) throw new Stopped();
          current.writer = tabId;
          current.writtenAt = Date.now();
          await AsyncStorage.setItem(META, JSON.stringify(current));
        };
        await save();

        const here = (otherTab && (await load())) || latest.current;
        const real = here.quests.filter((q) => !q.sample);
        const mine = toDoc({
          ...here,
          quests: real,
          abandoned: here.abandoned?.filter((q) => !q.sample),
          // Tracking a sample says nothing about what is tracked on the board.
          trackedId: real.some((q) => q.id === here.trackedId) ? here.trackedId : null,
        });
        const { doc, refused } = await sync(api, current, mine, save);
        base.current = current.base;
        dispatch({ type: 'synced', before: mine, after: doc });
        setBoardUrl(current.boardUrl);
        setLastSynced(new Date());
        setStatus(refused ? 'refused' : 'synced');
        // The new login has proved itself, so the broad one can go.
        if (!usesLegacyLogin()) await retireLegacyLogin().catch(() => {});
        setLegacy(usesLegacyLogin());
      });
    } catch (error) {
      if (error instanceof Stopped) return;
      if (error instanceof SignedOut) {
        await forgetLogin('trello');
        setConnected(false);
        setStatus('signedOut');
      } else if (error instanceof BoardNeeded) setStatus('boardless');
      else if (error instanceof BoardLost) setStatus('lost');
      else if (error instanceof Unreachable) setStatus('offline');
      else {
        console.warn('Trello sync failed', error);
        setStatus('failed');
      }
    } finally {
      running.current = false;
      if (again.current) {
        again.current = false;
        void run();
      }
    }
  }, [dispatch, setStatus]);

  // On opening, on coming back, and every so often in between.
  useEffect(() => {
    if (!ready || !trelloAvailable) return;
    const visible = () => document.visibilityState === 'visible';
    const wake = () => visible() && void run();
    void run();
    const timer = setInterval(wake, EVERY);
    window.addEventListener('focus', wake);
    window.addEventListener('online', wake);
    window.addEventListener('offline', wake);
    document.addEventListener('visibilitychange', wake);
    return () => {
      clearInterval(timer);
      window.removeEventListener('focus', wake);
      window.removeEventListener('online', wake);
      window.removeEventListener('offline', wake);
      document.removeEventListener('visibilitychange', wake);
    };
  }, [ready, run]);

  // Shortly after a change here.
  useEffect(() => {
    if (!ready || !connected || !base.current || sameDoc(base.current, toDoc(state))) return;
    const timer = setTimeout(() => void run(), SETTLE);
    return () => clearTimeout(timer);
  }, [ready, connected, state, run]);

  const value: Trello = {
    available: trelloAvailable,
    connected,
    legacy,
    status: syncing ? 'syncing' : outcome,
    outcome,
    stuck,
    health: !trelloAvailable
      ? 'none'
      : outcome === 'signedOut' || outcome === 'lost' || outcome === 'boardless' || outcome === 'refused' || stuck
        ? 'trouble'
        : outcome === 'offline' || outcome === 'failed'
          ? 'waiting'
          : connected
            ? 'good'
            : 'off',
    lastSynced,
    boardUrl,
    connect: () => void connect(),
    disconnect: async () => {
      // What was synced is remembered, so reconnecting carries on without making copies.
      setConnected(false);
      setStatus('off');
      await forgetLogin('user');
    },
    syncNow: () => void run(),
    startOver: async () => {
      await AsyncStorage.removeItem(META);
      base.current = null;
      void run();
    },
  };
  return <Context.Provider value={value}>{children}</Context.Provider>;
}

/** The user disconnected while a sync was under way. */
class Stopped extends Error {}

export function useTrello() {
  const trello = useContext(Context);
  if (!trello) throw new Error('useTrello must be used inside TrelloProvider');
  return trello;
}
