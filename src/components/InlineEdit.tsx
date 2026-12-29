import { useEffect, useRef, useState } from 'react';
import { StyleProp, TextStyle } from 'react-native';

import { Field } from './ui';

type Props = {
  label: string;
  initial?: string;
  placeholder?: string;
  /** Called with trimmed, non-empty, changed text. */
  onSave: (text: string, how: 'enter' | 'leave') => void;
  onClose: () => void;
  /** Stay open after Enter, ready for another entry. */
  repeat?: boolean;
  style?: StyleProp<TextStyle>;
};

/** Edits text in place. Enter or leaving saves, Escape cancels. */
export function InlineEdit({ label, initial = '', placeholder, onSave, onClose, repeat, style }: Props) {
  const [text, setText] = useState(initial);
  const settled = useRef(false);

  const settle = (how: 'enter' | 'leave') => {
    if (settled.current) return;
    settled.current = true;
    const trimmed = text.trim();
    if (trimmed && trimmed !== initial) onSave(trimmed, how);
  };

  // Going to another screen mid-edit should not lose what was typed.
  const latest = useRef(settle);
  latest.current = settle;
  useEffect(() => () => latest.current('leave'), []);

  return (
    <Field
      autoFocus
      selectTextOnFocus={!!initial}
      value={text}
      onChangeText={setText}
      placeholder={placeholder}
      aria-label={label}
      returnKeyType="done"
      submitBehavior="submit"
      // The web version doesn't know submitBehavior yet.
      blurOnSubmit={false}
      onSubmitEditing={() => {
        const again = repeat && !!text.trim();
        settle('enter');
        if (again) {
          setText('');
          settled.current = false;
        } else onClose();
      }}
      onKeyPress={(e) => {
        if (e.nativeEvent.key !== 'Escape') return;
        settled.current = true;
        onClose();
      }}
      onBlur={() => {
        settle('leave');
        onClose();
      }}
      style={style}
    />
  );
}
