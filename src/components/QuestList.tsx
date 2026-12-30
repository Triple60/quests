import { useState } from 'react';
import { Platform, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import { useQuests } from '@/quests/store';
import { Quest, QuestKind } from '@/quests/types';
import { color, font } from '@/theme';

import { DragHandle } from './DragHandle';
import { Glyph, Lantern, TabIcon } from './Icons';
import { InlineEdit } from './InlineEdit';
import { canHover, Reveal, Revealed } from './Reveal';
import { Button } from './ui';
import { useKeepInView } from './useKeepInView';
import { useReorder } from './useReorder';

const tabs: { tab: QuestKind; label: string }[] = [
  { tab: 'main', label: 'Main quests' },
  { tab: 'side', label: 'Side quests' },
];

const empty: Record<QuestKind, string> = {
  main: 'No main quests yet. Add one for something big enough to need a few steps.',
  side: 'No side quests yet. Add one for a small thing you would like to get to.',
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
            <Text style={[styles.tabText, on && { color: color.text }]}>{t.label}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}

type RowProps = { quest: Quest; on: boolean; place: number; onOpen: (quest: Quest) => void };

function Row({ quest, on, place, onOpen }: RowProps) {
  const { trackedId } = useQuests();
  const completed = !!quest.completedAt;
  const total = quest.objectives.length;
  const ref = useKeepInView(on, `${quest.kind}${completed}${place}`);
  const second = on ? color.inkMuted : completed ? color.faded : color.muted;
  return (
    <Pressable
      ref={ref}
      role="button"
      aria-current={on ? 'true' : undefined}
      onPress={() => onOpen(quest)}
      style={({ pressed }) => [styles.row, on && styles.rowOn, styles.fill, pressed && { opacity: 0.75 }]}>
      <View style={styles.name}>
        <Text
          style={[
            styles.title,
            completed && { color: color.faded },
            on && { color: completed ? color.inkMuted : color.ink },
          ]}>
          {quest.title}
        </Text>
        {!!quest.region && (
          <Text numberOfLines={1} style={[styles.region, { color: second }]}>
            {quest.region}
          </Text>
        )}
      </View>
      {quest.id === trackedId && (
        <View role="img" aria-label="Tracked">
          <Lantern size={22} color={on ? color.ink : color.lantern} />
        </View>
      )}
      {completed ? (
        <View role="img" aria-label="Completed">
          <Glyph name="check" size={20} color={second} />
        </View>
      ) : (
        total > 0 && (
          <Text style={[styles.meta, { color: second }]}>
            {quest.objectives.filter((o) => o.done).length} of {total}
          </Text>
        )
      )}
    </Pressable>
  );
}

export function QuestList({ highlight, onOpen }: { highlight: boolean; onOpen: (quest: Quest) => void }) {
  const store = useQuests();
  const {
    visible,
    selected,
    tab,
    quests,
    hideCompleted,
    completedCount,
    dispatch,
    editing,
    edit,
    movable,
    placeQuest,
  } = store;
  const [dragging, setDragging] = useState(false);
  const { row, handle } = useReorder(
    movable.map((q) => q.id),
    { gap: GAP, onPlace: placeQuest, onDragging: setDragging },
  );
  const line = (quest: Quest, i: number) => {
    const on = highlight && quest.id === selected?.id;
    const content = <Row quest={quest} on={on} place={i} onOpen={onOpen} />;
    const canMove = movable.length > 1 && movable.includes(quest);
    if (!canMove) return <View key={quest.id}>{content}</View>;
    return (
      <Reveal key={quest.id} {...row(quest.id)} style={[styles.line, row(quest.id).style]}>
        {content}
        <Revealed style={canHover() && styles.gutter}>
          <DragHandle
            {...handle(quest.id)}
            tint={on && canHover() ? color.inkMuted : undefined}
            style={canHover() && styles.slim}
          />
        </Revealed>
      </Reveal>
    );
  };
  const open = visible.filter((q) => !q.completedAt);

  return (
    <ScrollView
      style={{ flex: 1 }}
      contentContainerStyle={styles.list}
      keyboardShouldPersistTaps="handled"
      // On web the handle scrolls the list itself.
      scrollEnabled={!dragging || Platform.OS === 'web'}>
      {editing?.at === 'newQuest' ? (
        <InlineEdit
          label={`New ${tab} quest`}
          placeholder="Name your quest"
          onSave={(title, how) => {
            const quest = store.add(title);
            if (how === 'enter') {
              onOpen(quest);
              edit({ at: 'newObjective' });
            }
          }}
          onClose={() => store.stopEditing('newQuest')}
          style={styles.newField}
        />
      ) : (
        <Button
          label={`New ${tab} quest`}
          tone="plain"
          icon={<Glyph name="plus" size={18} color={color.lantern} />}
          onPress={() => edit({ at: 'newQuest' })}
          style={styles.new}
        />
      )}

      {open.length === 0 && <Text style={styles.empty}>{empty[tab]}</Text>}
      {open.map(line)}

      {completedCount > 0 && (
        <Pressable
          role="button"
          aria-expanded={!hideCompleted}
          onPress={() => dispatch({ type: 'hideCompleted', hide: !hideCompleted })}
          style={({ pressed }) => [styles.divider, pressed && { opacity: 0.65 }]}>
          <Text style={styles.dividerText}>
            {hideCompleted ? 'Show' : 'Hide'} completed ({completedCount})
          </Text>
          <View style={styles.rule} />
        </Pressable>
      )}
      {visible.filter((q) => q.completedAt).map(line)}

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

const GAP = 2;

const styles = StyleSheet.create({
  tabs: { flexDirection: 'row', borderBottomWidth: 1, borderBottomColor: color.line },
  tab: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    minHeight: 54,
    borderBottomWidth: 3,
    borderBottomColor: 'transparent',
  },
  tabOn: { borderBottomColor: color.text },
  tabText: { fontFamily: font.bold, fontSize: 17, color: color.muted },
  list: { padding: 10, gap: GAP },
  line: { flexDirection: 'row', alignItems: 'center' },
  fill: { flex: 1 },
  // The margin beside the title is free, so the handle needs no space of its own.
  gutter: { position: 'absolute', left: -6, top: 0, bottom: 0, justifyContent: 'center' },
  slim: { width: 20 },
  new: { alignSelf: 'flex-start', marginLeft: 4, marginBottom: 2 },
  newField: { fontFamily: font.title, fontSize: 22, marginBottom: 2 },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    minHeight: 52,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 4,
  },
  rowOn: { backgroundColor: color.text },
  name: { flex: 1 },
  region: { fontFamily: font.medium, fontSize: 16, lineHeight: 20 },
  title: { fontFamily: font.title, fontSize: 23, lineHeight: 26, color: color.text },
  meta: { fontFamily: font.medium, fontSize: 16 },
  empty: { fontFamily: font.body, fontSize: 18, lineHeight: 26, color: color.muted, padding: 14 },
  divider: { flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 44, paddingHorizontal: 14, marginTop: 8 },
  dividerText: { fontFamily: font.medium, fontSize: 16, color: color.muted },
  rule: { flex: 1, height: 1, backgroundColor: color.line },
  samples: { alignSelf: 'flex-start', marginTop: 14, marginLeft: 6 },
});
