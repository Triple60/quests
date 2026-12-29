import AsyncStorage from '@react-native-async-storage/async-storage';

import { QuestState } from './types';

/**
 * The only place that knows where quests are kept.
 * Trello sync will be added behind this module.
 */
export const STORAGE_KEY = 'quests/v1';

export function parseState(raw: string): QuestState | null {
  try {
    const data = JSON.parse(raw);
    return data?.version === 1 && Array.isArray(data.quests) ? (data as QuestState) : null;
  } catch {
    return null;
  }
}

export async function load(): Promise<QuestState | null> {
  const raw = await AsyncStorage.getItem(STORAGE_KEY);
  if (raw === null) return null;
  const state = parseState(raw);
  // Keep unreadable data aside instead of overwriting it.
  if (!state) await AsyncStorage.setItem(`${STORAGE_KEY}-unreadable`, raw);
  return state;
}

let queue: Promise<unknown> = Promise.resolve();

/** Saves run one after another so an older write can't land last. */
export function save(state: QuestState): Promise<void> {
  const write = queue.then(() => AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(state)));
  queue = write.catch(() => {});
  return write;
}
