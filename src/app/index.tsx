import { router, useIsFocused } from 'expo-router';
import { Platform, StyleSheet, Text, useWindowDimensions, View } from 'react-native';

import { Hud } from '@/components/Hud';
import { Glyph } from '@/components/Icons';
import { QuestDetail } from '@/components/QuestDetail';
import { QuestList, Tabs } from '@/components/QuestList';
import { Screen } from '@/components/Screen';
import { ShortcutBar, useLogShortcuts } from '@/components/Shortcuts';
import { IconButton, Panel } from '@/components/ui';
import { useQuests } from '@/quests/store';
import { Quest } from '@/quests/types';
import { color, font, WIDE } from '@/theme';

export default function Log() {
  const wide = useWindowDimensions().width >= WIDE;
  const focused = useIsFocused();
  const { selected, select } = useQuests();
  const shortcuts = useLogShortcuts();

  const open = (quest: Quest) => {
    select(quest);
    if (!wide) router.push({ pathname: '/quest', params: { id: quest.id } });
  };

  return (
    <Screen wide={wide} footer={wide && focused && Platform.OS === 'web' && <ShortcutBar shortcuts={shortcuts} />}>
      <View style={styles.header}>
        <Text role="heading" aria-level={1} style={[styles.name, wide && { fontSize: 44, lineHeight: 50 }]}>
          Quests
        </Text>
        <IconButton label="Settings" onPress={() => router.push('/settings')}>
          <Glyph name="gear" size={24} color={color.text} />
        </IconButton>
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
              <Text style={styles.none}>Add a quest to see its objectives here.</Text>
            )}
          </Panel>
        )}
      </View>
      <Hud onOpen={open} />
    </Screen>
  );
}

const styles = StyleSheet.create({
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  name: { fontFamily: font.title, fontSize: 36, lineHeight: 42, color: color.text, paddingHorizontal: 4 },
  panes: { flex: 1, flexDirection: 'row', gap: 16 },
  side: { width: 400, overflow: 'hidden' },
  fill: { flex: 1, overflow: 'hidden' },
  none: { fontFamily: font.body, fontSize: 19, color: color.muted, padding: 36 },
});
