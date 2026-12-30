import { useState } from 'react';
import { Platform, ScrollView, StyleSheet, Text, useWindowDimensions, View } from 'react-native';

import { useQuests } from '@/quests/store';
import { nextObjective, Quest } from '@/quests/types';
import { color, EXTRA_WIDE, font } from '@/theme';

import { About } from './About';
import { Comments } from './Comments';
import { Glyph, Lantern, TabIcon } from './Icons';
import { InlineEdit } from './InlineEdit';
import { Reveal, Revealed } from './Reveal';
import { Trail } from './Trail';
import { Button, IconButton } from './ui';

export function QuestDetail({ quest, compact }: { quest: Quest; compact?: boolean }) {
  const { trackedId, dispatch, complete, reopen, move, abandon, editing, edit, stopEditing } = useQuests();
  const [dragging, setDragging] = useState(false);
  const split = useWindowDimensions().width >= EXTRA_WIDE;
  const tracked = trackedId === quest.id;
  const open = quest.completedAt === null;
  const finished = quest.objectives.length > 0 && !nextObjective(quest);
  const titleSize = compact ? styles.titleCompact : styles.titleWide;

  const finish =
    editing?.at === 'abandon' ? (
      <View style={styles.finish}>
        <Text role="alert" style={styles.confirm}>
          Abandon this quest? You can restore it later from Settings.
        </Text>
        <Button label="Abandon quest" tone="danger" onPress={() => abandon(quest)} />
        <Button label="Keep quest" onPress={() => edit(null)} />
      </View>
    ) : (
      <View style={styles.finish}>
        <Button
          label={open ? 'Complete quest' : 'Reopen quest'}
          tone={open && finished ? 'solid' : 'quiet'}
          onPress={() => (open ? complete(quest) : reopen(quest))}
        />
        <Button label="Abandon quest" tone="danger" onPress={() => edit({ at: 'abandon' })} />
      </View>
    );

  return (
    <ScrollView
      style={{ flex: 1 }}
      contentContainerStyle={[styles.content, split && styles.splitContent, compact && styles.compact]}
      keyboardShouldPersistTaps="handled"
      automaticallyAdjustKeyboardInsets
      // Lets a dragged objective move without the page moving too. On web the handle scrolls the page itself.
      scrollEnabled={!dragging || Platform.OS === 'web'}>
      <Reveal>
        {!open && <Text style={styles.status}>Completed</Text>}
        {editing?.at === 'title' ? (
          <InlineEdit
            label="Quest title"
            initial={quest.title}
            onSave={(title) => dispatch({ type: 'rename', id: quest.id, title })}
            onClose={() => stopEditing('title')}
            style={[styles.title, titleSize, styles.titleField]}
          />
        ) : (
          <Reveal style={styles.titleRow}>
            <Text role="heading" aria-level={2} style={[styles.title, titleSize]}>
              {quest.title}
            </Text>
            <Revealed style={!compact && styles.quillWide}>
              <IconButton label="Edit title" onPress={() => edit({ at: 'title' })}>
                <Glyph name="quill" size={24} color={color.lantern} />
              </IconButton>
            </Revealed>
          </Reveal>
        )}
        <About quest={quest} />
      </Reveal>

      <View style={styles.actions}>
        {open && (
          <Button
            label={tracked ? 'Stop tracking' : 'Track quest'}
            icon={<Lantern size={20} color={tracked ? color.lantern : color.text} />}
            onPress={() => dispatch({ type: 'track', id: tracked ? null : quest.id })}
          />
        )}
        <Button
          label={quest.kind === 'main' ? 'Move to side' : 'Move to main'}
          icon={<TabIcon tab={quest.kind === 'main' ? 'side' : 'main'} size={20} color={color.text} />}
          onPress={() => move(quest)}
        />
      </View>

      {split ? (
        <View style={styles.columns}>
          <View style={styles.objectives}>
            <Trail quest={quest} onDragging={setDragging} />
            {finish}
          </View>
          <View style={styles.comments}>
            <Comments quest={quest} beside />
          </View>
        </View>
      ) : (
        <>
          <Trail quest={quest} onDragging={setDragging} />
          <Comments quest={quest} />
          {finish}
        </>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  content: { padding: 36, gap: 26, maxWidth: 940 },
  splitContent: { maxWidth: 1700 },
  columns: { flexDirection: 'row', gap: 56 },
  objectives: { flex: 5, gap: 26 },
  comments: { flex: 4 },
  compact: { padding: 20, gap: 22 },
  status: { fontFamily: font.medium, fontSize: 17, color: color.muted },
  titleRow: { flexDirection: 'row', alignItems: 'flex-start', gap: 4 },
  title: { fontFamily: font.title, color: color.text, flexShrink: 1 },
  titleWide: { fontSize: 46, lineHeight: 50 },
  titleCompact: { fontSize: 36, lineHeight: 40 },
  // Lines the quill up with the middle of the capitals.
  quillWide: { marginTop: 6 },
  titleField: { paddingVertical: 4, marginHorizontal: -13, marginVertical: -5 },
  actions: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  finish: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 10 },
  confirm: { fontFamily: font.medium, fontSize: 18, color: color.text },
});
