export type QuestKind = 'main' | 'side';

export type Objective = { id: string; text: string; done: boolean };

export type Comment = { id: string; text: string; createdAt: string; editedAt?: string };

/**
 * Shaped to map onto Trello later:
 * quest -> card, kind -> list, objectives -> checklist, comments -> comments.
 */
export type Quest = {
  id: string;
  title: string;
  kind: QuestKind;
  /** Oldest first. */
  comments: Comment[];
  objectives: Objective[];
  completedAt: string | null;
  createdAt: string;
  /** Example content that has not been changed by the user. */
  sample?: boolean;
};

export type QuestState = {
  version: 1;
  quests: Quest[];
  trackedId: string | null;
  hideCompleted?: boolean;
  /** Newest first. Would be archived cards in Trello. */
  abandoned?: Quest[];
};

let counter = 0;
export const newId = () =>
  `${Date.now().toString(36)}-${(counter++).toString(36)}-${Math.random().toString(36).slice(2, 8)}`;

export const nextObjective = (quest: Quest) => quest.objectives.find((o) => !o.done);

export const otherKind = (kind: QuestKind): QuestKind => (kind === 'main' ? 'side' : 'main');
