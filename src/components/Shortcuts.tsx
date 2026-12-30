import { router } from 'expo-router';
import { useEffect, useRef } from 'react';
import { Platform, StyleSheet, Text, View } from 'react-native';

import { useQuests } from '@/quests/store';
import { otherKind } from '@/quests/types';
import { color, font } from '@/theme';

export type Shortcut = {
  /** Shown on the key caps. */
  keys: string[];
  label: string;
  /** Works, but is only listed in Settings. */
  quiet?: boolean;
  /** Returns the action for a pressed key, or nothing if it isn't ours. */
  on?: (key: string, shift: boolean) => (() => void) | undefined;
};

export const is = (wanted: string, run: () => void) => (key: string) =>
  key.toLowerCase() === wanted ? run : undefined;

/** Everything the keyboard can do, as listed in Settings. */
export const allShortcuts: { group: string; items: { keys: string[]; label: string }[] }[] = [
  {
    group: 'Getting around',
    items: [
      { keys: ['↑', '↓'], label: 'Select a quest' },
      { keys: ['←', '→'], label: 'Switch between main and side quests' },
      { keys: ['/'], label: 'Search everything in your quests' },
      { keys: ['H'], label: 'Hide or show completed quests' },
      { keys: ['S'], label: 'Open settings' },
      { keys: ['?'], label: 'Show this list' },
    ],
  },
  {
    group: 'The selected quest',
    items: [
      { keys: ['1–9'], label: 'Check or uncheck an objective by its position' },
      { keys: ['O'], label: 'Add an objective' },
      { keys: ['E'], label: 'Edit the title' },
      { keys: ['R'], label: 'Edit the region' },
      { keys: ['D'], label: 'Edit the description' },
      { keys: ['J'], label: 'Add to the log' },
      { keys: ['T'], label: 'Track or stop tracking' },
      { keys: ['Shift', '↑', '↓'], label: 'Move up or down the list' },
      { keys: ['M'], label: 'Move between main and side' },
      { keys: ['C'], label: 'Complete or reopen' },
      { keys: ['Del'], label: 'Abandon' },
    ],
  },
  {
    group: 'Anywhere',
    items: [
      { keys: ['N'], label: 'Start a new quest in the open tab' },
      { keys: ['Z'], label: 'Undo, while the message is showing' },
      { keys: ['Enter'], label: 'Save what you are typing' },
      { keys: ['Esc'], label: 'Cancel, or go back' },
    ],
  },
];

/** What the keyboard can do in the log right now. */
export function useLogShortcuts(): Shortcut[] {
  const store = useQuests();
  const { visible, selected: quest, select, tab, setTab, editing, edit, dispatch, trackedId } = store;

  switch (editing?.at) {
    case 'newQuest':
    case 'title':
    case 'objective':
      return [
        { keys: ['Enter'], label: editing.at === 'newQuest' ? 'Add quest' : 'Save' },
        { keys: ['Esc'], label: 'Cancel' },
      ];
    case 'region':
      return [
        ...(store.regions.some((r) => r !== quest?.region) ? [{ keys: ['↑', '↓'], label: 'Choose' }] : []),
        { keys: ['Enter'], label: 'Save' },
        { keys: ['Esc'], label: 'Cancel' },
      ];
    case 'newObjective':
      return [
        { keys: ['Enter'], label: 'Add and start another' },
        { keys: ['Esc'], label: 'Done' },
      ];
    case 'description':
    case 'newComment':
    case 'comment':
      return [
        { keys: ['Enter'], label: editing.at === 'newComment' ? 'Add' : 'Save' },
        { keys: ['Shift', 'Enter'], label: 'New line' },
        { keys: ['Esc'], label: 'Cancel' },
      ];
    case 'abandon':
      return [
        { keys: ['Enter'], label: 'Abandon quest', on: is('enter', () => quest && store.abandon(quest)) },
        { keys: ['Esc'], label: 'Keep quest', on: is('escape', () => edit(null)) },
      ];
  }

  if (store.search) {
    return [
      ...(store.results.length > 1
        ? [
            {
              keys: ['↑', '↓'],
              label: 'Select',
              on: (key: string) =>
                key === 'ArrowDown'
                  ? () => store.stepResult(1)
                  : key === 'ArrowUp'
                    ? () => store.stepResult(-1)
                    : undefined,
            },
          ]
        : []),
      ...(quest && store.results.length
        ? [
            {
              keys: ['Enter'],
              label: 'Open',
              on: is('enter', () => {
                select(quest);
                store.setSearch(null);
              }),
            },
          ]
        : []),
      { keys: ['Esc'], label: 'Close search', on: is('escape', () => store.setSearch(null)) },
    ];
  }

  const list: Shortcut[] = [];
  if (visible.length > 1) {
    list.push({
      keys: ['↑', '↓'],
      label: 'Select',
      on: (key, shift) => {
        const step = shift ? 0 : key === 'ArrowDown' ? 1 : key === 'ArrowUp' ? -1 : 0;
        const target = step && visible[visible.findIndex((q) => q.id === quest?.id) + step];
        return target ? () => select(target) : undefined;
      },
    });
  }
  const place = store.movable.findIndex((q) => q.id === quest?.id);
  if (quest && place >= 0) {
    list.push({
      quiet: true,
      keys: ['Shift', '↑', '↓'],
      label: 'Reorder',
      on: (key, shift) => {
        const to = place + (key === 'ArrowDown' ? 1 : key === 'ArrowUp' ? -1 : 0);
        const possible = shift && to !== place && to >= 0 && to < store.movable.length;
        return possible ? () => store.placeQuest(quest.id, to) : undefined;
      },
    });
  }
  list.push(
    {
      keys: ['←', '→'],
      label: 'Switch tab',
      on: (key) =>
        (key === 'ArrowLeft' && tab === 'side') || (key === 'ArrowRight' && tab === 'main')
          ? () => setTab(otherKind(tab))
          : undefined,
    },
    { keys: ['N'], label: 'New quest', on: is('n', () => edit({ at: 'newQuest' })) },
  );
  if (quest) {
    const count = Math.min(quest.objectives.length, 9);
    if (count) {
      list.push({
        keys: count > 1 ? [`1–${count}`] : ['1'],
        label: 'Check off',
        on: (key) => {
          const objective = /^[1-9]$/.test(key) ? quest.objectives[Number(key) - 1] : undefined;
          return objective
            ? () => dispatch({ type: 'toggleObjective', id: quest.id, objectiveId: objective.id })
            : undefined;
        },
      });
    }
    const tracked = trackedId === quest.id;
    list.push({ keys: ['O'], label: 'Add objective', on: is('o', () => edit({ at: 'newObjective' })) });
    if (!quest.completedAt) {
      list.push({
        keys: ['T'],
        label: tracked ? 'Untrack' : 'Track',
        on: is('t', () => dispatch({ type: 'track', id: tracked ? null : quest.id })),
      });
    }
    list.push(
      {
        keys: ['C'],
        label: quest.completedAt ? 'Reopen' : 'Complete',
        on: is('c', () => (quest.completedAt ? store.reopen(quest) : store.complete(quest))),
      },
      { quiet: true, keys: ['E'], label: 'Title', on: is('e', () => edit({ at: 'title' })) },
      { quiet: true, keys: ['R'], label: 'Region', on: is('r', () => edit({ at: 'region' })) },
      { quiet: true, keys: ['D'], label: 'Description', on: is('d', () => edit({ at: 'description' })) },
      { quiet: true, keys: ['J'], label: 'Log', on: is('j', () => edit({ at: 'newComment' })) },
      { quiet: true, keys: ['M'], label: 'Move', on: is('m', () => store.move(quest)) },
      {
        quiet: true,
        keys: ['Del'],
        label: 'Abandon',
        on: is('delete', () => {
          // A quest that was just clicked would otherwise take the Enter that confirms this.
          (document.activeElement as HTMLElement | null)?.blur();
          edit({ at: 'abandon' });
        }),
      },
    );
  }
  if (store.completedCount) {
    list.push({
      quiet: true,
      keys: ['H'],
      label: 'Completed',
      on: is('h', () => dispatch({ type: 'hideCompleted', hide: !store.hideCompleted })),
    });
  }
  if (store.notice) list.push({ keys: ['Z'], label: 'Undo', on: is('z', store.undo) });
  list.push(
    { keys: ['/'], label: 'Search', on: is('/', () => store.setSearch({ query: '', index: 0 })) },
    { quiet: true, keys: ['S'], label: 'Settings', on: is('s', () => router.push('/settings')) },
    {
      keys: ['?'],
      label: 'All shortcuts',
      on: is('?', () => router.push({ pathname: '/settings', params: { view: 'shortcuts' } })),
    },
  );
  return list;
}

export function Keys({ keys }: { keys: string[] }) {
  return (
    <View style={styles.keys}>
      {keys.map((key) => (
        <View key={key} style={styles.cap}>
          <Text style={styles.key}>{key}</Text>
        </View>
      ))}
    </View>
  );
}

/** Listens for keys, and shows the most useful ones along the bottom. */
export function ShortcutBar({ shortcuts }: { shortcuts: Shortcut[] }) {
  const latest = useRef(shortcuts);
  latest.current = shortcuts;

  useEffect(() => {
    if (Platform.OS !== 'web') return;
    const onKey = (e: KeyboardEvent) => {
      const el = e.target as HTMLElement;
      if (e.metaKey || e.ctrlKey || e.altKey || /^(INPUT|TEXTAREA)$/.test(el.tagName)) return;
      if (e.repeat && !e.key.startsWith('Arrow')) return;
      // Leave Enter to a focused button.
      if (e.key === 'Enter' && el.closest('button, [role]')) return;
      for (const shortcut of latest.current) {
        const run = shortcut.on?.(e.key, e.shiftKey);
        if (run) {
          e.preventDefault();
          run();
          return;
        }
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  return (
    <View role="region" aria-label="Keyboard shortcuts" style={styles.bar}>
      {shortcuts
        .filter((s) => !s.quiet)
        .map((shortcut) => (
          <View key={shortcut.label} style={styles.item}>
            <Keys keys={shortcut.keys} />
            <Text style={styles.label}>{shortcut.label}</Text>
          </View>
        ))}
    </View>
  );
}

const styles = StyleSheet.create({
  bar: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    columnGap: 24,
    rowGap: 6,
    minHeight: 44,
    paddingVertical: 9,
    paddingHorizontal: 20,
    backgroundColor: color.panelDeep,
  },
  item: { flexDirection: 'row', alignItems: 'center', gap: 7 },
  keys: { flexDirection: 'row', gap: 4 },
  cap: {
    minWidth: 24,
    height: 24,
    paddingHorizontal: 6,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 4,
    backgroundColor: color.text,
  },
  key: { fontFamily: font.bold, fontSize: 14, lineHeight: 18, color: color.ink },
  label: { fontFamily: font.medium, fontSize: 16, color: color.text },
});
