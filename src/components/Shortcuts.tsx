import { useEffect, useRef } from 'react';
import { Platform, StyleSheet, Text, View } from 'react-native';

import { useQuests } from '@/quests/store';
import { otherKind } from '@/quests/types';
import { color, font } from '@/theme';

type Shortcut = {
  /** Shown on the key caps. */
  keys: string[];
  label: string;
  /** Returns the action for a pressed key, or nothing if it isn't ours. */
  on?: (key: string) => (() => void) | undefined;
};

/** What the keyboard can do right now. Drives both the keys and the bar. */
function useShortcutList(): Shortcut[] {
  const store = useQuests();
  const { visible, selected: quest, select, tab, setTab, editing, edit, dispatch, trackedId } = store;

  const is = (wanted: string, run: () => void) => (key: string) => (key.toLowerCase() === wanted ? run : undefined);

  switch (editing?.at) {
    case 'newQuest':
    case 'title':
    case 'objective':
      return [
        { keys: ['Enter'], label: editing.at === 'newQuest' ? 'Add quest' : 'Save' },
        { keys: ['Esc'], label: 'Cancel' },
      ];
    case 'newObjective':
      return [
        { keys: ['Enter'], label: 'Add and start another' },
        { keys: ['Esc'], label: 'Done' },
      ];
    case 'notes':
      return [{ keys: ['Esc'], label: 'Done' }];
    case 'abandon':
      return [
        { keys: ['Enter'], label: 'Abandon quest', on: is('enter', () => quest && store.abandon(quest)) },
        { keys: ['Esc'], label: 'Keep quest', on: is('escape', () => edit(null)) },
      ];
  }

  const list: Shortcut[] = [];
  if (visible.length > 1) {
    list.push({
      keys: ['↑', '↓'],
      label: 'Select',
      on: (key) => {
        const step = key === 'ArrowDown' ? 1 : key === 'ArrowUp' ? -1 : 0;
        const target = step && visible[visible.findIndex((q) => q.id === quest?.id) + step];
        return target ? () => select(target) : undefined;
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
    { keys: ['N'], label: 'New', on: is('n', () => edit({ at: 'newQuest' })) },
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
    list.push(
      { keys: ['O'], label: 'Objective', on: is('o', () => edit({ at: 'newObjective' })) },
      { keys: ['E'], label: 'Title', on: is('e', () => edit({ at: 'title' })) },
      { keys: ['J'], label: 'Notes', on: is('j', () => edit({ at: 'notes' })) },
    );
    if (!quest.completedAt) {
      const tracked = trackedId === quest.id;
      list.push({
        keys: ['T'],
        label: tracked ? 'Untrack' : 'Track',
        on: is('t', () => dispatch({ type: 'track', id: tracked ? null : quest.id })),
      });
    }
    list.push(
      {
        keys: ['M'],
        label: quest.kind === 'main' ? 'Move to side' : 'Move to main',
        on: is('m', () => store.move(quest)),
      },
      {
        keys: ['C'],
        label: quest.completedAt ? 'Reopen' : 'Complete',
        on: is('c', () => (quest.completedAt ? store.reopen(quest) : store.complete(quest))),
      },
      { keys: ['Del'], label: 'Abandon', on: is('delete', () => edit({ at: 'abandon' })) },
    );
  }
  if (store.completedCount) {
    list.push({
      keys: ['H'],
      label: store.hideCompleted ? 'Show completed' : 'Hide completed',
      on: is('h', () => dispatch({ type: 'hideCompleted', hide: !store.hideCompleted })),
    });
  }
  if (store.notice) list.push({ keys: ['Z'], label: 'Undo', on: is('z', store.undo) });
  return list;
}

/** Keyboard control for the log, with a bar of what each key does. */
export function Shortcuts() {
  const list = useShortcutList();
  const latest = useRef(list);
  latest.current = list;

  useEffect(() => {
    if (Platform.OS !== 'web') return;
    const onKey = (e: KeyboardEvent) => {
      const el = e.target as HTMLElement;
      if (e.metaKey || e.ctrlKey || e.altKey || /^(INPUT|TEXTAREA)$/.test(el.tagName)) return;
      if (e.repeat && !e.key.startsWith('Arrow')) return;
      // Leave Enter to a focused button.
      if (e.key === 'Enter' && el.closest('button, [role]')) return;
      for (const shortcut of latest.current) {
        const run = shortcut.on?.(e.key);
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
      {list.map((shortcut) => (
        <View key={shortcut.label} style={styles.item}>
          {shortcut.keys.map((key) => (
            
              <View key={key} style={styles.cap}>
                <Text style={styles.key}>{key}</Text>
              </View>
            
          ))}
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
    columnGap: 16,
    rowGap: 6,
    minHeight: 44,
    paddingVertical: 9,
    paddingHorizontal: 20,
    backgroundColor: color.panelDeep,
  },
  item: { flexDirection: 'row', alignItems: 'center', gap: 4 },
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
  label: { fontFamily: font.medium, fontSize: 15, color: color.text, marginLeft: 3 },
});
