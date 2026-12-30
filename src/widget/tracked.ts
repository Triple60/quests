import { nextObjective, QuestState } from '@/quests/types';

/** What the widget shows. */
export type Tracked = { id: string; title: string; next: string; progress: string };

export function tracked({ quests, trackedId }: Pick<QuestState, 'quests' | 'trackedId'>): Tracked {
  const quest = quests.find((q) => q.id === trackedId);
  if (!quest) return { id: '', title: '', next: 'No quest tracked', progress: '' };
  const { length } = quest.objectives;
  const done = quest.objectives.filter((o) => o.done).length;
  return {
    id: quest.id,
    title: quest.title,
    next: nextObjective(quest)?.text ?? (length ? 'Every objective is done' : 'No objectives set'),
    progress: length ? `${done} of ${length} done` : '',
  };
}
