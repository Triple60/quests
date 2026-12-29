import { Redirect, router, useLocalSearchParams } from 'expo-router';
import { StyleSheet, Text, useWindowDimensions, View } from 'react-native';

import { Hud } from '@/components/Hud';
import { Glyph } from '@/components/Icons';
import { QuestDetail } from '@/components/QuestDetail';
import { Screen } from '@/components/Screen';
import { IconButton, Panel } from '@/components/ui';
import { useQuests } from '@/quests/store';
import { color, font, WIDE } from '@/theme';

const back = () => (router.canGoBack() ? router.back() : router.replace('/'));

/** Phone only. Wider screens show the same details beside the list. */
export default function QuestScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { quests, select } = useQuests();
  const wide = useWindowDimensions().width >= WIDE;
  const quest = quests.find((q) => q.id === id);

  if (wide || !quest) return <Redirect href="/" />;

  return (
    <Screen>
      <View style={styles.header}>
        <IconButton label="Back to quests" onPress={back}>
          <Glyph name="back" size={26} color={color.text} />
        </IconButton>
        <Text style={styles.kind}>{quest.completedAt ? 'Completed' : quest.kind === 'main' ? 'Main quest' : 'Side quest'}</Text>
      </View>
      <Panel style={styles.panel}>
        <QuestDetail key={quest.id} quest={quest} compact onComplete={back} />
      </Panel>
      <Hud
        onOpen={(q) => {
          select(q.id);
          router.setParams({ id: q.id });
        }}
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  header: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  kind: { fontFamily: font.bold, fontSize: 18, color: color.text },
  panel: { flex: 1, overflow: 'hidden' },
});
