import { requireOptionalNativeModule } from 'expo';

import { showTracked } from '@/widget/show';
import { tracked } from '@/widget/tracked';

import { syncWhileClosed } from './closed';

/** See modules/background-refresh. */
type Native = {
  /** Resolves when iOS wakes the app to refresh. */
  next(): Promise<void>;
  /** Lets iOS put the app back to sleep. */
  finish(success: boolean): Promise<void>;
};

/** Long enough for a finished sync to reach the widget and storage. */
const SETTLE = 700;
let live: (() => Promise<void>) | null = null;

/** While the app is in memory it does its own syncing, so that what's on screen stays right. */
export function refreshWith(sync: () => Promise<void>) {
  live = sync;
  return () => {
    if (live === sync) live = null;
  };
}

async function refresh() {
  if (live) {
    await live();
    await new Promise((done) => setTimeout(done, SETTLE));
    return true;
  }
  return syncWhileClosed((before, after) => {
    // iOS limits how often a widget may change.
    if (JSON.stringify(tracked(before)) !== JSON.stringify(tracked(after))) showTracked(tracked(after));
  });
}

export async function listenForRefresh() {
  const native = requireOptionalNativeModule<Native>('BackgroundRefresh');
  if (!native) return;
  for (;;) {
    await native.next();
    const success = await refresh().catch(() => false);
    await native.finish(success);
  }
}
