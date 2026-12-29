import { router, useIsFocused } from 'expo-router';
import { useEffect } from 'react';
import { Platform, StyleSheet, Text, useWindowDimensions, View } from 'react-native';

import { Hud } from '@/components/Hud';
import { Glyph } from '@/components/Icons';
import { QuestDetail } from '@/components/QuestDetail';
import { QuestList, tabOrder, Tabs } from '@/components/QuestList';
import { Screen } from '@/components/Screen';
import { Button, Panel } from '@/components/ui';
import { useQuests } from '@/quests/store';
import { Quest } from '@/quests/types';
import { color, font, WIDE } from '@/theme';

/** Arrow keys move through the log, as a controller would. */
function useArrowKeys(enabled: boolean) {
  const { visible, selected, select, tab, setTab } = useQuests();
  useEffect(() => {
    if (Platform.OS !== 'web' || !enabled) return;
    const onKey = (e: KeyboardEvent) => {
      const el = e.target as HTMLElement;
      if (e.metaKey || e.ctrlKey || e.altKey || /^(INPUT|TEXTAREA)$/.test(el.tagName)) return;
      const row = visible.findIndex((q) => q.id === selected?.id);
      const column = tabOrder.indexOf(tab);
      if (e.key === 'ArrowDown' && visible[row + 1]) select(visible[row + 1].id);
      else if (e.key === 'ArrowUp' && visible[row - 1]) select(visible[row - 1].id);
      else if (e.key === 'ArrowRight' && tabOrder[column + 1]) setTab(tabOrder[column + 1]);
      else if (e.key === 'ArrowLeft' && tabOrder[column - 1]) setTab(tabOrder[column - 1]);
      else return;
      e.preventDefault();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [enabled, visible, selected, select, tab, setTab]);
}

export default function Log() {
  const wide = useWindowDimensions().width >= WIDE;
  const focused = useIsFocused();
  const { tab, selected, select } = useQuests();
  useArrowKeys(wide && focused);

  const open = (quest: Quest) => {
    select(quest.id);
    if (!wide) router.push({ pathname: '/quest', params: { id: quest.id } });
  };

  return (
    <Screen wide={wide}>
      <View style={styles.header}>
        <Text role="heading" aria-level={1} style={[styles.name, wide && { fontSize: 44, lineHeight: 50 }]}>
          Quests
        </Text>
        <Button
          tone="solid"
          label="New quest"
          icon={<Glyph name="plus" size={18} color={color.ink} />}
          onPress={() => router.push({ pathname: '/edit', params: { kind: tab === 'side' ? 'side' : 'main' } })}
        />
      </View>
      <View style={styles.panes}>
        <Panel style={wide ? styles.side : styles.fill}>
          <Tabs />
          <QuestList highlight={wide} onOpen={open} />
        </Panel>
        {wide && (
          <Panel style={styles.fill}>
            {selected ? (
              <QuestDetail key={selected.id} quest={selected} />
            ) : (
              <Text style={styles.none}>Pick a quest to see its objectives.</Text>
            )}
          </Panel>
        )}
      </View>
      <Hud onOpen={open} />
    </Screen>
  );
}

const styles = StyleSheet.create({
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 4 },
  name: { fontFamily: font.title, fontSize: 36, lineHeight: 42, color: color.text },
  panes: { flex: 1, flexDirection: 'row', gap: 16 },
  side: { width: 400, overflow: 'hidden' },
  fill: { flex: 1, overflow: 'hidden' },
  none: { fontFamily: font.body, fontSize: 19, color: color.muted, padding: 36 },
});
