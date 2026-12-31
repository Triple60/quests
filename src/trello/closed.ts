import { reducer } from '@/quests/reducer';
import { load, save } from '@/quests/storage';
import { QuestState } from '@/quests/types';

import { createApi, SignedOut, Unreachable } from './api';
import { credentials, forgetLogin, isLoggedIn, loginId } from './auth';
import { inTurn } from './device';
import { loadMeta, saveMeta, shareable } from './meta';
import { sync } from './sync';

/** Syncing while the app is closed, straight to storage because no screen is there to do it. */

let opened = false;
let work: Promise<unknown> = Promise.resolve();

/** From here on the app does the syncing. Resolves once storage is safe to read. */
export function takeOver(): Promise<unknown> {
  opened = true;
  return work;
}

export function syncWhileClosed(show: (before: QuestState, after: QuestState) => void): Promise<boolean> {
  const attempt = inTurn('quests-trello', async () => {
    if (opened || !isLoggedIn()) return false;
    const [meta, before] = await Promise.all([loadMeta(), load()]);
    // The first sync sets up the board, which is better done with the app open.
    if (!meta || !before) return false;

    const login = loginId();
    const api = createApi((rejected) => {
      // Between requests is a safe place to stop: what was sent so far has been written down.
      if (opened) throw new Unreachable('The app was opened');
      return credentials(rejected);
    });
    const same = () => {
      if (loginId() !== login) throw new Unreachable('Disconnected');
    };
    const mine = shareable(before);
    await sync(
      api,
      meta,
      mine,
      async () => {
        same();
        await saveMeta(meta);
      },
      async (doc) => {
        same();
        const after = reducer(before, { type: 'synced', before: mine, after: doc });
        await save(after);
        show(before, after);
      },
    );
    return true;
  }).catch((error) => {
    if (error instanceof SignedOut && isLoggedIn()) forgetLogin('trello');
    else if (!(error instanceof Unreachable)) console.warn('Trello sync failed', error);
    return false;
  });
  work = attempt;
  return attempt;
}
