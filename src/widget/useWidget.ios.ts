import { useEffect } from 'react';

import { useQuests } from '@/quests/store';

import { tracked } from './tracked';
import widget from './TrackedQuest';

/** Keeps the widget in step with the quests, including changes that arrive from Trello while the app is open. */
export function useWidget() {
  const { ready, quests, trackedId } = useQuests();
  const now = ready ? JSON.stringify(tracked({ quests, trackedId })) : null;
  useEffect(() => {
    if (now) widget.updateSnapshot(JSON.parse(now));
  }, [now]);
}
