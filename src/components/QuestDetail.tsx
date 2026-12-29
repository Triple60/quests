import { router } from 'expo-router';
import { ScrollView, StyleSheet, Text, View } from 'react-native';

import { useQuests } from '@/quests/store';
import { nextObjective, Quest } from '@/quests/types';
import { color, font } from '@/theme';

import { Lantern } from './Icons';
import { Notes } from './Notes';
import { Trail } from './Trail';
import { Button } from './ui';

export function QuestDetail({ quest, compact, onComplete }: { quest: Quest; compact?: boolean; onComplete?: () => void }) {
  const { trackedId, dispatch, complete, select } = useQuests();
  const tracked = trackedId === quest.id;
  const open = quest.completedAt === null;
  const finished = quest.objectives.length > 0 && !nextObjective(quest);

  return (
    <ScrollView
      style={{ flex: 1 }}
      contentContainerStyle={[styles.content, compact && styles.compact]}
      keyboardShouldPersistTaps="handled"
      automaticallyAdjustKeyboardInsets>
      <View>
        {!!quest.region && <Text style={styles.region}>{quest.region}</Text>}
        <Text role="heading" aria-level={2} style={[styles.title, compact && { fontSize: 36, lineHeight: 40 }]}>
          {quest.title}
        </Text>
        {!!quest.story && <Text style={styles.story}>{quest.story}</Text>}
      </View>

      <View style={styles.actions}>
        {open && (
          <Button
            label={tracked ? 'Stop tracking' : 'Track quest'}
            icon={<Lantern size={20} color={tracked ? color.lantern : color.text} />}
            onPress={() => dispatch({ type: 'track', id: tracked ? null : quest.id })}
          />
        )}
        <Button label="Edit" onPress={() => router.push({ pathname: '/edit', params: { id: quest.id } })} />
      </View>

      <Trail quest={quest} />
      <Notes quest={quest} />

      <View style={styles.finish}>
        {open ? (
          <Button
            label="Complete quest"
            tone={finished ? 'solid' : 'quiet'}
            onPress={() => {
              complete(quest);
              onComplete?.();
            }}
          />
        ) : (
          <Button
            label="Reopen quest"
            onPress={() => {
              dispatch({ type: 'reopen', id: quest.id });
              select(quest.id);
            }}
          />
        )}
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  content: { padding: 36, gap: 26, maxWidth: 760 },
  compact: { padding: 20, gap: 22 },
  region: { fontFamily: font.medium, fontSize: 17, color: color.muted },
  title: { fontFamily: font.title, fontSize: 46, lineHeight: 50, color: color.text },
  story: { fontFamily: font.body, fontSize: 19, lineHeight: 27, color: color.text, marginTop: 10, maxWidth: 560 },
  actions: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  finish: { alignItems: 'flex-start' },
});
