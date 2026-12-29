export type QuestKind = 'main' | 'side';

export type Objective = { id: string; text: string; done: boolean };

/**
 * Shaped to map onto Trello later:
 * quest -> card, kind/completed -> list, region -> label,
 * story + notes -> description, objectives -> checklist.
 */
export type Quest = {
  id: string;
  title: string;
  kind: QuestKind;
  region: string;
  story: string;
  notes: string;
  objectives: Objective[];
  completedAt: string | null;
  createdAt: string;
  sample?: boolean;
};

export type QuestState = { version: 1; quests: Quest[]; trackedId: string | null };

export type QuestDraft = Pick<Quest, 'title' | 'kind' | 'region' | 'story' | 'objectives'>;

export type Tab = QuestKind | 'completed';

let counter = 0;
export const newId = () =>
  `${Date.now().toString(36)}-${(counter++).toString(36)}-${Math.random().toString(36).slice(2, 8)}`;

export const nextObjective = (quest: Quest) => quest.objectives.find((o) => !o.done);

export const inTab = (quest: Quest, tab: Tab) =>
  tab === 'completed' ? quest.completedAt !== null : quest.completedAt === null && quest.kind === tab;
