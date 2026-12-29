import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { useQuests } from '@/quests/store';
import { Quest } from '@/quests/types';
import { color, font } from '@/theme';

import { Glyph } from './Icons';
import { Button, Field } from './ui';

/** Free-form musings. Saves as you type. */
export function Notes({ quest }: { quest: Quest }) {
  const { dispatch } = useQuests();
  const [open, setOpen] = useState(false);

  if (!quest.notes && !open) {
    return (
      <Button
        label="Add notes"
        tone="plain"
        icon={<Glyph name="plus" size={18} color={color.lantern} />}
        onPress={() => setOpen(true)}
        style={{ alignSelf: 'flex-start', marginTop: -20 }}
      />
    );
  }
  return (
    <View>
      <Text role="heading" aria-level={3} style={styles.heading}>
        Notes
      </Text>
      <Field
        multiline
        autoFocus={open}
        value={quest.notes}
        onChangeText={(notes) => dispatch({ type: 'notes', id: quest.id, notes })}
        onBlur={() => setOpen(false)}
        placeholder="Anything worth remembering"
        aria-label="Notes"
        style={styles.field}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  heading: { fontFamily: font.title, fontSize: 24, color: color.text, marginBottom: 8 },
  field: { minHeight: 110, lineHeight: 25, textAlignVertical: 'top' },
});
