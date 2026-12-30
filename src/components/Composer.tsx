import { ReactNode, useState } from 'react';
import { Platform, StyleSheet, View } from 'react-native';

import { canHover } from './Reveal';
import { Button, Field } from './ui';

type ComposerProps = {
  label: string;
  action: string;
  active: boolean;
  initial: string;
  onChange?: (text: string) => void;
  onFocus?: () => void;
  onLeave: (text: string) => void;
  onSubmit: (text: string) => void;
  onCancel: () => void;
  extra?: ReactNode;
  /** Saving nothing means removing it, rather than cancelling. */
  clearable?: boolean;
};

/** A box for longer text. Enter saves, Shift+Enter starts a new line. */
export function Composer({
  label,
  action,
  active,
  initial,
  onChange,
  onFocus,
  onLeave,
  onSubmit,
  onCancel,
  extra,
  clearable,
}: ComposerProps) {
  const [text, setText] = useState(initial);
  const submit = () => (text.trim() || clearable ? onSubmit(text.trim()) : onCancel());

  return (
    <View style={styles.composer}>
      <Field
        multiline
        autoFocus={active}
        value={text}
        onChangeText={(next) => {
          setText(next);
          onChange?.(next);
        }}
        onFocus={(e) => {
          if (Platform.OS === 'web') toEnd(e.target as unknown as HTMLTextAreaElement);
          onFocus?.();
        }}
        onBlur={() => onLeave(text)}
        onKeyPress={(e) => {
          const key = e.nativeEvent as { key: string; shiftKey?: boolean; isComposing?: boolean };
          if (key.key === 'Escape') onCancel();
          // A phone's return key always starts a new line.
          if (Platform.OS === 'web' && canHover() && key.key === 'Enter' && !key.shiftKey && !key.isComposing) {
            e.preventDefault();
            submit();
          }
        }}
        aria-label={label}
        placeholder={label}
        style={styles.field}
      />
      <View style={styles.actions}>
        <Button keepFocus label={action} tone="solid" onPress={submit} />
        <Button keepFocus label="Cancel" onPress={onCancel} />
        {extra}
      </View>
    </View>
  );
}

/** Starts typing after what is there, with the buttons below in view. */
function toEnd(input: HTMLTextAreaElement) {
  input.setSelectionRange(input.value.length, input.value.length);
  requestAnimationFrame(() => input.parentElement?.scrollIntoView({ block: 'nearest' }));
}

const styles = StyleSheet.create({
  composer: { gap: 8, marginTop: 6 },
  field: { minHeight: 74, lineHeight: 25, textAlignVertical: 'top' },
  actions: { flexDirection: 'row', gap: 8, alignItems: 'center' },
});
