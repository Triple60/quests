import { useEffect } from 'react';

import { useQuests } from '@/quests/store';

import { showTracked } from './show';
import { tracked } from './tracked';

/** Keeps the widget in step with the quests, including changes that arrive from Trello while the app is open. */
export function useWidget() {
  const { ready, quests, trackedId } = useQuests();
  const now = ready ? JSON.stringify(tracked({ quests, trackedId })) : null;
  useEffect(() => {
    if (now) showTracked(JSON.parse(now));
  }, [now]);
}
