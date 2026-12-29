import { Quest, QuestKind, QuestState } from './types';

const quest = (
  id: string,
  kind: QuestKind,
  title: string,
  region: string,
  story: string,
  objectives: [string, boolean][],
  extra: Partial<Quest> = {},
): Quest => ({
  id: `sample-${id}`,
  kind,
  title,
  region,
  story,
  notes: '',
  objectives: objectives.map(([text, done], i) => ({ id: `sample-${id}-${i}`, text, done })),
  completedAt: null,
  createdAt: '2026-12-29T00:00:00.000Z',
  sample: true,
  ...extra,
});

export const sampleState: QuestState = {
  version: 1,
  trackedId: 'sample-log',
  quests: [
    quest(
      'log',
      'main',
      'Build the quest log',
      'Workshop',
      'To-do lists feel like chores. This one should feel like setting out in the morning.',
      [
        ['Choose how to build it', true],
        ['Get the quest log running in a browser', true],
        ['Try it for a few days and note what feels off', false],
        ['Open it on the iPhone', false],
        ['Connect it to Trello', false],
      ],
      { notes: 'Widget idea: show only the tracked quest and its next objective.' },
    ),
    quest(
      'trip',
      'main',
      'Plan the spring trip',
      'Travel',
      'A week away with no laptop. Booking early keeps it cheap and makes it real.',
      [
        ['Agree on dates', true],
        ['Pick between the coast and the mountains', false],
        ['Book somewhere to stay', false],
        ['Work out how to get there', false],
      ],
    ),
    quest('money', 'main', 'Get finances in order', 'Home', 'Know where the money goes before tax season does.', [
      ['Gather statements from every account', false],
      ['Cancel subscriptions that no longer get used', false],
      ['Set up a monthly transfer to savings', false],
    ]),
    quest('tap', 'side', 'Silence the dripping tap', 'Home', 'It has been dripping since October.', [
      ['Find out which washer it needs', true],
      ['Buy the washer', false],
      ['Turn off the water and swap it', false],
    ]),
    quest('books', 'side', 'Return the library books', 'Errands', '', [
      ['Find the third book', false],
      ['Drop them all off', false],
    ]),
    quest('knives', 'side', 'Sharpen the kitchen knives', 'Home', 'Tomatoes should not put up a fight.', []),
    quest(
      'name',
      'side',
      'Name the app',
      'Workshop',
      'Plain beats clever.',
      [['Settle on a name', true]],
      { completedAt: '2026-12-29T00:00:00.000Z' },
    ),
  ],
};
