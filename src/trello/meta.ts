import AsyncStorage from '@react-native-async-storage/async-storage';

import { QuestState } from '@/quests/types';

import { Doc, toDoc } from './merge';
import { Meta } from './sync';

/** What the last sync left behind. */
const META = 'quests/trello';

export async function loadMeta(): Promise<Meta | null> {
  const raw = await AsyncStorage.getItem(META);
  try {
    const meta = raw && JSON.parse(raw);
    return meta?.version === 1 ? meta : null;
  } catch {
    return null;
  }
}

export const saveMeta = (meta: Meta) => AsyncStorage.setItem(META, JSON.stringify(meta));
export const forgetMeta = () => AsyncStorage.removeItem(META);

/** What this device brings to a sync. Examples have no place on a real board. */
export function shareable(state: QuestState): Doc {
  const quests = state.quests.filter((q) => !q.sample);
  return toDoc({
    ...state,
    quests,
    abandoned: state.abandoned?.filter((q) => !q.sample),
    // Tracking a sample says nothing about what is tracked on the board.
    trackedId: quests.some((q) => q.id === state.trackedId) ? state.trackedId : null,
  });
}
