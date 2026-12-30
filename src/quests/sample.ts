import { Quest, QuestKind, QuestState } from './types';

const quest = (
  id: string,
  kind: QuestKind,
  title: string,
  objectives: [string, boolean][],
  extra: Partial<Quest> = {},
): Quest => ({
  id: `sample-${id}`,
  kind,
  title,
  comments: [],
  objectives: objectives.map(([text, done], i) => ({ id: `sample-${id}-${i}`, text, done })),
  completedAt: null,
  createdAt: '2026-12-29T00:00:00.000Z',
  sample: true,
  ...extra,
});

const comment = (id: string, text: string) => ({
  comments: [{ id: `sample-${id}`, text, createdAt: '2026-12-29T17:00:00.000Z' }],
});

const finished = { completedAt: '2026-12-29T00:00:00.000Z' };

export const sampleState: QuestState = {
  version: 1,
  trackedId: 'sample-log',
  quests: [
    quest(
      'log',
      'main',
      'Build the quest log',
      [
        ['Choose how to build it', true],
        ['Get the quest log running in a browser', true],
        ['Try it for a few days and note what feels off', false],
        ['Open it on the iPhone', false],
        ['Connect it to Trello', false],
      ],
      comment('widget', 'Widget idea: show only the tracked quest and its next objective.'),
    ),
    quest(
      'trip',
      'main',
      'Plan the spring trip',
      [
        ['Agree on dates', true],
        ['Pick between the coast and the mountains', false],
        ['Book somewhere to stay', false],
        ['Work out how to get there', false],
      ],
      {
        region: 'Travel',
        description: 'A week by the sea or in the hills, before the summer crowds.',
        ...comment('laptop', 'A week away with no laptop. Booking early keeps it cheap and makes it real.'),
      },
    ),
    quest('money', 'main', 'Get finances in order', [
      ['Gather statements from every account', false],
      ['Cancel subscriptions that no longer get used', false],
      ['Set up a monthly transfer to savings', false],
    ]),
    quest(
      'desk',
      'main',
      'Set up the home office',
      [
        ['Clear out the spare room', true],
        ['Find a desk that fits', true],
        ['Hide the cables', false],
      ],
      { region: 'Home', ...finished },
    ),
    quest(
      'tap',
      'side',
      'Silence the dripping tap',
      [
        ['Find out which washer it needs', true],
        ['Buy the washer', false],
        ['Turn off the water and swap it', false],
      ],
      { region: 'Home' },
    ),
    quest(
      'books',
      'side',
      'Return the library books',
      [
        ['Find the third book', false],
        ['Drop them all off', false],
      ],
      { region: 'Errands' },
    ),
    quest('knives', 'side', 'Sharpen the kitchen knives', [], { region: 'Home' }),
    quest('name', 'side', 'Name the app', [['Settle on a name', true]], finished),
  ],
};
