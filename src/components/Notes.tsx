import { ComponentRef, useEffect, useRef } from 'react';
import { StyleSheet, Text, TextInput, View } from 'react-native';

import { useQuests } from '@/quests/store';
import { Quest } from '@/quests/types';
import { color, font } from '@/theme';

import { Field } from './ui';

/** Free-form musings. Always editable, saved as you type. */
export function Notes({ quest }: { quest: Quest }) {
  const { dispatch, editing, edit, stopEditing } = useQuests();
  const input = useRef<ComponentRef<typeof TextInput>>(null);
  const active = editing?.at === 'notes';

  useEffect(() => {
    if (active) input.current?.focus();
  }, [active]);

  return (
    <View>
      <Text role="heading" aria-level={3} style={styles.heading}>
        Notes
      </Text>
      <Field
        ref={input}
        multiline
        value={quest.notes}
        onChangeText={(notes) => dispatch({ type: 'notes', id: quest.id, notes })}
        onFocus={() => edit({ at: 'notes' })}
        onBlur={() => stopEditing('notes')}
        onKeyPress={(e) => {
          if (e.nativeEvent.key === 'Escape') input.current?.blur();
        }}
        placeholder="Anything worth remembering"
        aria-label="Notes"
        style={styles.field}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  heading: { fontFamily: font.title, fontSize: 24, color: color.text, marginBottom: 8 },
  field: { minHeight: 96, lineHeight: 25, textAlignVertical: 'top' },
});
