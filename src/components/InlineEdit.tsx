import { useEffect, useRef, useState } from 'react';
import { StyleProp, StyleSheet, TextStyle, View } from 'react-native';

import { Button, Field } from './ui';

type Props = {
  label: string;
  initial?: string;
  placeholder?: string;
  /** Called with trimmed, changed text. Never empty, unless `clearable`. */
  onSave: (text: string, how: 'enter' | 'leave') => void;
  onClose: () => void;
  /** Stay open after Enter, ready for another entry. */
  repeat?: boolean;
  clearable?: boolean;
  /** Offered below the field. The arrow keys step through them. */
  suggestions?: string[];
  style?: StyleProp<TextStyle>;
};

/** Edits text in place. Enter or leaving saves, Escape cancels. */
export function InlineEdit({
  label,
  initial = '',
  placeholder,
  onSave,
  onClose,
  repeat,
  clearable,
  suggestions,
  style,
}: Props) {
  const [text, setText] = useState(initial);
  const settled = useRef(false);
  // Suggestions follow what was typed, not what the arrow keys filled in.
  const [typed, setTyped] = useState('');
  const wanted = typed.trim().toLowerCase();
  const offers = (suggestions ?? []).filter((s) => s.toLowerCase().includes(wanted)).slice(0, 8);

  const settle = (how: 'enter' | 'leave', value = text) => {
    if (settled.current) return;
    settled.current = true;
    const trimmed = value.trim();
    if ((trimmed || clearable) && trimmed !== initial) onSave(trimmed, how);
  };

  // Going to another screen mid-edit should not lose what was typed.
  const latest = useRef(settle);
  latest.current = settle;
  useEffect(() => () => latest.current('leave'), []);

  const field = (
    <Field
      autoFocus
      selectTextOnFocus={!!initial}
      value={text}
      onChangeText={(next) => {
        setText(next);
        setTyped(next);
      }}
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
        const { key } = e.nativeEvent;
        if (key === 'Escape') {
          settled.current = true;
          onClose();
        } else if (offers.length && (key === 'ArrowDown' || key === 'ArrowUp')) {
          e.preventDefault();
          const step = key === 'ArrowDown' ? 1 : -1;
          const now = offers.indexOf(text);
          setText(offers[now < 0 ? (step > 0 ? 0 : offers.length - 1) : (now + step + offers.length) % offers.length]);
        }
      }}
      onBlur={() => {
        settle('leave');
        onClose();
      }}
      style={style}
    />
  );
  if (!offers.length) return field;
  return (
    <View>
      {field}
      <View role="group" aria-label="Suggestions" style={styles.offers}>
        {offers.map((offer) => (
          <Button
            key={offer}
            keepFocus
            label={offer}
            tone={offer === text ? 'solid' : 'quiet'}
            onPress={() => {
              settle('enter', offer);
              onClose();
            }}
            style={styles.offer}
          />
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  offers: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 8 },
  offer: { minHeight: 36, paddingHorizontal: 12 },
});
