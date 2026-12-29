import { router, useIsFocused, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Platform, Pressable, ScrollView, StyleSheet, Text, useWindowDimensions, View } from 'react-native';

import { Notices } from '@/components/Hud';
import { Glyph } from '@/components/Icons';
import { Screen } from '@/components/Screen';
import { allShortcuts, is, Keys, ShortcutBar } from '@/components/Shortcuts';
import { TrelloSettings } from '@/components/TrelloSettings';
import { Button, IconButton, Panel } from '@/components/ui';
import { useQuests } from '@/quests/store';
import { color, font, sideWidth, WIDE } from '@/theme';

type Page = 'abandoned' | 'trello' | 'shortcuts';

const pages: { view: Page; label: string }[] = [
  { view: 'abandoned', label: 'Abandoned quests' },
  { view: 'trello', label: 'Trello' },
  { view: 'shortcuts', label: 'Keyboard shortcuts' },
];

const back = () => (router.canGoBack() ? router.back() : router.replace('/'));

export default function Settings() {
  const params = useLocalSearchParams<{ view?: Page }>();
  const { width } = useWindowDimensions();
  const wide = width >= WIDE;
  const focused = useIsFocused();
  const { abandoned = [], notice, undo } = useQuests();
  const [view, setView] = useState<Page>(pages.some((p) => p.view === params.view) ? params.view! : 'abandoned');
  const step = (by: number) => {
    const next = pages[pages.findIndex((p) => p.view === view) + by];
    return next && (() => setView(next.view));
  };

  const keyboard = [
    {
      keys: ['↑', '↓'],
      label: 'Select',
      on: (key: string) => (key === 'ArrowUp' ? step(-1) : key === 'ArrowDown' ? step(1) : undefined),
    },
    ...(notice ? [{ keys: ['Z'], label: 'Undo', on: is('z', undo) }] : []),
    { keys: ['Esc'], label: 'Back to quests', on: is('escape', back) },
  ];

  return (
    <Screen wide={wide} footer={wide && focused && Platform.OS === 'web' && <ShortcutBar shortcuts={keyboard} />}>
      <View style={styles.header}>
        <IconButton label="Back to quests" onPress={back}>
          <Glyph name="back" size={26} color={color.text} />
        </IconButton>
        <Text role="heading" aria-level={1} style={[styles.name, wide && { fontSize: 44, lineHeight: 50 }]}>
          Settings
        </Text>
      </View>
      <View style={styles.panes}>
        {wide && (
          <Panel style={[styles.menu, { width: sideWidth(width) }]}>
            {pages.map((page) => {
              const on = page.view === view;
              return (
                <Pressable
                  key={page.view}
                  role="button"
                  aria-current={on ? 'true' : undefined}
                  onPress={() => setView(page.view)}
                  style={({ pressed }) => [styles.item, on && styles.itemOn, pressed && { opacity: 0.75 }]}>
                  <Text style={[styles.itemText, on && { color: color.ink }]}>{page.label}</Text>
                  {page.view === 'abandoned' && abandoned.length > 0 && (
                    <Text style={[styles.count, on && { color: color.inkMuted }]}>{abandoned.length}</Text>
                  )}
                </Pressable>
              );
            })}
          </Panel>
        )}
        <Panel style={styles.main}>
          <ScrollView contentContainerStyle={[styles.content, !wide && { padding: 20 }]}>
            {/* Phones show everything on one page, and have no keyboard to list shortcuts for. */}
            {(!wide || view === 'trello') && <Trello />}
            {(!wide || view === 'abandoned') && <Abandoned />}
            {wide && view === 'shortcuts' && <AllShortcuts />}
          </ScrollView>
        </Panel>
      </View>
      <Notices />
    </Screen>
  );
}

function Trello() {
  return (
    <View>
      <Text role="heading" aria-level={2} style={styles.title}>
        Trello
      </Text>
      <TrelloSettings />
    </View>
  );
}

function Abandoned() {
  const { abandoned = [], restore } = useQuests();
  return (
    <View>
      <Text role="heading" aria-level={2} style={styles.title}>
        Abandoned quests
      </Text>
      {abandoned.length === 0 && (
        <Text style={styles.body}>Quests you abandon are kept here, comments and all, in case you want them back.</Text>
      )}
      {abandoned.map((quest) => {
        const total = quest.objectives.length;
        const done = quest.objectives.filter((o) => o.done).length;
        return (
          <View key={quest.id} style={styles.row}>
            <View style={{ flex: 1 }}>
              <Text style={styles.quest}>{quest.title}</Text>
              <Text style={styles.meta}>
                {quest.kind === 'main' ? 'Main quest' : 'Side quest'}
                {quest.completedAt ? ', completed' : total ? `, ${done} of ${total} done` : ''}
              </Text>
            </View>
            <Button label="Restore" aria-label={`Restore ${quest.title}`} onPress={() => restore(quest)} />
          </View>
        );
      })}
    </View>
  );
}

function AllShortcuts() {
  return (
    <View style={{ gap: 28 }}>
      <Text role="heading" aria-level={2} style={[styles.title, { marginBottom: 0 }]}>
        Keyboard shortcuts
      </Text>
      <View style={styles.groups}>
        {allShortcuts.map(({ group, items }) => (
          <View key={group} style={styles.group}>
            <Text role="heading" aria-level={3} style={styles.groupName}>
              {group}
            </Text>
            {items.map((item) => (
              <View key={item.label} style={styles.shortcut}>
                <View style={styles.keys}>
                  <Keys keys={item.keys} />
                </View>
                <Text style={[styles.body, { flex: 1 }]}>{item.label}</Text>
              </View>
            ))}
          </View>
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  header: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  name: { fontFamily: font.title, fontSize: 36, lineHeight: 42, color: color.text },
  panes: { flex: 1, flexDirection: 'row', gap: 16 },
  menu: { padding: 10, gap: 2 },
  main: { flex: 1, overflow: 'hidden' },
  item: { flexDirection: 'row', alignItems: 'center', minHeight: 52, paddingHorizontal: 14, borderRadius: 4 },
  itemOn: { backgroundColor: color.text },
  itemText: { flex: 1, fontFamily: font.title, fontSize: 23, lineHeight: 26, color: color.text },
  count: { fontFamily: font.medium, fontSize: 16, color: color.muted },
  content: { padding: 36, gap: 36, maxWidth: 1100 },
  title: { fontFamily: font.title, fontSize: 34, lineHeight: 40, color: color.text, marginBottom: 12 },
  body: { fontFamily: font.body, fontSize: 18, lineHeight: 25, color: color.text },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 16,
    paddingVertical: 12,
    borderTopWidth: 1,
    borderTopColor: color.line,
  },
  quest: { fontFamily: font.title, fontSize: 23, lineHeight: 27, color: color.text },
  meta: { fontFamily: font.medium, fontSize: 16, color: color.muted },
  groups: { flexDirection: 'row', flexWrap: 'wrap', columnGap: 40, rowGap: 28 },
  group: { flexGrow: 1, flexBasis: 300, gap: 10 },
  groupName: { fontFamily: font.bold, fontSize: 18, color: color.muted },
  shortcut: { flexDirection: 'row', alignItems: 'center', gap: 14 },
  keys: { width: 62, flexDirection: 'row' },
});
