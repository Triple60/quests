import { Pressable, StyleSheet, Text, View } from 'react-native';

import { useQuests } from '@/quests/store';
import { Quest } from '@/quests/types';
import { color, font } from '@/theme';

import { Composer } from './Composer';
import { Glyph } from './Icons';
import { InlineEdit } from './InlineEdit';
import { canHover, Reveal, Revealed } from './Reveal';
import { IconButton } from './ui';

/** A quest's region and description. Both are optional, and whatever is missing can be added on hover. */
export function About({ quest }: { quest: Quest }) {
  const { editing, edit, stopEditing, regions, setRegion, dispatch } = useQuests();
  const at = editing?.at;

  const describe = (text: string) => {
    const description = text.trim();
    if (description !== (quest.description ?? '')) dispatch({ type: 'describe', id: quest.id, description });
    stopEditing('description');
  };
  const missing = [
    ...(quest.region ? [] : [{ label: 'Add region', at: 'region' as const }]),
    ...(quest.description ? [] : [{ label: 'Add description', at: 'description' as const }]),
  ];

  return (
    <>
      {at === 'region' ? (
        <InlineEdit
          key={quest.id}
          label="Region"
          placeholder="Home, Work, Errands"
          initial={quest.region}
          clearable
          suggestions={regions.filter((r) => r !== quest.region)}
          onSave={(region) => setRegion(quest, region)}
          onClose={() => stopEditing('region')}
          style={styles.regionField}
        />
      ) : (
        !!quest.region && (
          <Reveal style={styles.regionRow}>
            <Text style={styles.region}>{quest.region}</Text>
            <Revealed>
              <IconButton narrow label="Edit region" onPress={() => edit({ at: 'region' })}>
                <Glyph name="quill" size={18} color={color.lantern} />
              </IconButton>
            </Revealed>
          </Reveal>
        )
      )}

      {at === 'description' ? (
        <View style={styles.descriptionField}>
          <Composer
            key={quest.id}
            active
            clearable
            label="Description"
            action="Save"
            initial={quest.description ?? ''}
            onLeave={describe}
            onSubmit={describe}
            onCancel={() => stopEditing('description')}
          />
        </View>
      ) : (
        !!quest.description && (
          <Reveal style={styles.descriptionRow}>
            <Text selectable style={styles.description}>
              {quest.description}
            </Text>
            <Revealed style={styles.descriptionQuill}>
              <IconButton narrow label="Edit description" onPress={() => edit({ at: 'description' })}>
                <Glyph name="quill" size={18} color={color.lantern} />
              </IconButton>
            </Revealed>
          </Reveal>
        )
      )}

      {missing.length > 0 && at !== 'region' && at !== 'description' && (
        <Revealed style={[styles.missing, canHover() && styles.inGap]}>
          {missing.map((m) => (
            <Pressable key={m.at} role="button" onPress={() => edit({ at: m.at })} style={styles.add}>
              <Text style={styles.addText}>{m.label}</Text>
            </Pressable>
          ))}
        </Revealed>
      )}
    </>
  );
}

const styles = StyleSheet.create({
  regionRow: { flexDirection: 'row', alignItems: 'center', gap: 6, marginVertical: -4 },
  region: { fontFamily: font.medium, fontSize: 19, lineHeight: 24, color: color.muted, flexShrink: 1 },
  regionField: { marginTop: 8, maxWidth: 380 },
  descriptionRow: { flexDirection: 'row', alignItems: 'flex-start', gap: 6, marginTop: 6 },
  description: { fontFamily: font.body, fontSize: 19, lineHeight: 27, color: color.text, flexShrink: 1, maxWidth: 640 },
  // Lines the quill up with the first line of text.
  descriptionQuill: { marginVertical: -9 },
  descriptionField: { maxWidth: 640 },
  missing: { flexDirection: 'row', flexWrap: 'wrap', columnGap: 18 },
  // Uses the space above the buttons that is there anyway, so nothing moves on hover.
  inGap: { marginBottom: -24 },
  add: { minHeight: 28, justifyContent: 'center' },
  addText: { fontFamily: font.medium, fontSize: 18, lineHeight: 24, color: color.muted },
});
