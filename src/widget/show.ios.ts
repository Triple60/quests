import type { Tracked } from './tracked';
import widget from './TrackedQuest';

export const showTracked = (quest: Tracked) => widget.updateSnapshot(quest);
