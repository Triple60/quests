import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import { useQuests } from '@/quests/store';
import { Quest, Tab } from '@/quests/types';
import { color, font } from '@/theme';

import { Lantern, TabIcon } from './Icons';
import { Button } from './ui';

const tabs: { tab: Tab; label: string }[] = [
  { tab: 'main', label: 'Main' },
  { tab: 'side', label: 'Side' },
  { tab: 'completed', label: 'Completed' },
];
export const tabOrder = tabs.map((t) => t.tab);

const empty: Record<Tab, string> = {
  main: 'No main quests yet. Add one for something big enough to need a few steps.',
  side: 'No side quests yet. Add one for a small thing you would like to get to.',
  completed: 'Finished quests will be kept here.',
};

export function Tabs() {
  const { tab, setTab } = useQuests();
  return (
    <View role="tablist" style={styles.tabs}>
      {tabs.map((t) => {
        const on = t.tab === tab;
        return (
          <Pressable
            key={t.tab}
            role="tab"
            aria-selected={on}
            onPress={() => setTab(t.tab)}
            style={[styles.tab, on && styles.tabOn]}>
            <TabIcon tab={t.tab} color={on ? color.text : color.muted} />
            <Text numberOfLines={1} style={[styles.tabText, on && { color: color.text }]}>
              {t.label}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}

function progress(quest: Quest) {
  const total = quest.objectives.length;
  if (!total || quest.completedAt) return '';
  return `${quest.objectives.filter((o) => o.done).length} of ${total}`;
}

export function QuestList({ highlight, onOpen }: { highlight: boolean; onOpen: (quest: Quest) => void }) {
  const { visible, selected, trackedId, tab, quests, dispatch } = useQuests();
  return (
    <ScrollView style={{ flex: 1 }} contentContainerStyle={styles.list}>
      {visible.length === 0 && <Text style={styles.empty}>{empty[tab]}</Text>}
      {visible.map((quest) => {
        const on = highlight && quest.id === selected?.id;
        const second = on ? color.inkMuted : color.muted;
        return (
          <Pressable
            key={quest.id}
            role="button"
            aria-current={on ? 'true' : undefined}
            onPress={() => onOpen(quest)}
            style={({ pressed }) => [styles.row, on && styles.rowOn, pressed && { opacity: 0.75 }]}>
            <View style={{ flex: 1 }}>
              <Text style={[styles.title, on && { color: color.ink }]}>{quest.title}</Text>
              {!!quest.region && <Text style={[styles.meta, { color: second }]}>{quest.region}</Text>}
            </View>
            {quest.id === trackedId && (
              <View role="img" aria-label="Tracked">
                <Lantern size={22} color={on ? color.ink : color.lantern} />
              </View>
            )}
            {!!progress(quest) && <Text style={[styles.meta, { color: second }]}>{progress(quest)}</Text>}
          </Pressable>
        );
      })}
      {quests.some((q) => q.sample) && (
        <Button
          label="Remove sample quests"
          tone="plain"
          onPress={() => dispatch({ type: 'removeSamples' })}
          style={styles.samples}
        />
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  tabs: { flexDirection: 'row', borderBottomWidth: 1, borderBottomColor: color.line },
  tab: {
    flexGrow: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    minHeight: 54,
    paddingHorizontal: 10,
    borderBottomWidth: 3,
    borderBottomColor: 'transparent',
  },
  tabOn: { borderBottomColor: color.text },
  tabText: { fontFamily: font.bold, fontSize: 17, color: color.muted },
  list: { padding: 10, gap: 2 },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    minHeight: 64,
    paddingHorizontal: 14,
    paddingVertical: 9,
    borderRadius: 4,
  },
  rowOn: { backgroundColor: color.text },
  title: { fontFamily: font.title, fontSize: 23, lineHeight: 26, color: color.text },
  meta: { fontFamily: font.medium, fontSize: 16 },
  empty: { fontFamily: font.body, fontSize: 18, lineHeight: 26, color: color.muted, padding: 14 },
  samples: { alignSelf: 'flex-start', marginTop: 14, marginLeft: 6 },
});
