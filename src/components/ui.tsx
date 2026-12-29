import { ComponentProps, ReactNode, useState } from 'react';
import { Platform, Pressable, StyleProp, StyleSheet, Text, TextInput, View, ViewStyle } from 'react-native';

import { color, font, growWithText, noOutline } from '@/theme';

type ButtonProps = {
  label: string;
  onPress: () => void;
  icon?: ReactNode;
  tone?: 'solid' | 'quiet' | 'danger' | 'plain';
  style?: StyleProp<ViewStyle>;
  'aria-label'?: string;
  keepFocus?: boolean;
};

export function Button({
  label,
  'aria-label': ariaLabel,
  onPress,
  icon,
  tone = 'quiet',
  style,
  keepFocus,
}: ButtonProps) {
  return (
    <Pressable
      role="button"
      aria-label={ariaLabel}
      onPress={onPress}
      {...(keepFocus && holdFocus)}
      style={({ pressed }) => [
        styles.button,
        tone === 'solid' && styles.solid,
        tone === 'plain' && styles.plain,
        pressed && styles.pressed,
        style,
      ]}>
      {icon}
      <Text
        style={[
          styles.buttonText,
          tone === 'solid' && { color: color.ink },
          tone === 'danger' && { color: color.danger },
        ]}>
        {label}
      </Text>
    </Pressable>
  );
}

/** On web, stops a click from taking focus, so an open text field stays open. */
const holdFocus = (
  Platform.OS === 'web' ? { onMouseDown: (e: { preventDefault: () => void }) => e.preventDefault() } : {}
) as object;

/** The browser's own tooltip, since an icon alone may not explain itself. */
export function tooltip(node: unknown, text: string) {
  if (Platform.OS === 'web' && node) (node as HTMLElement).title = text;
}

type IconButtonProps = {
  label: string;
  onPress: () => void;
  children: ReactNode;
  keepFocus?: boolean;
  narrow?: boolean;
};

export function IconButton({ label, onPress, children, keepFocus, narrow }: IconButtonProps) {
  return (
    <Pressable
      role="button"
      aria-label={label}
      onPress={onPress}
      {...(keepFocus && holdFocus)}
      ref={(node) => tooltip(node, label)}
      style={({ pressed }) => [styles.iconButton, narrow && styles.narrow, pressed && styles.pressed]}>
      {children}
    </Pressable>
  );
}

export function Field({ style, multiline, onFocus, onBlur, ...props }: ComponentProps<typeof TextInput>) {
  const [focused, setFocused] = useState(false);
  return (
    <TextInput
      placeholderTextColor={color.muted}
      multiline={multiline}
      onFocus={(e) => {
        setFocused(true);
        onFocus?.(e);
      }}
      onBlur={(e) => {
        setFocused(false);
        onBlur?.(e);
      }}
      style={[styles.field, noOutline, multiline && growWithText, focused && { borderColor: color.lantern }, style]}
      {...props}
    />
  );
}

export function Panel({ children, style }: { children: ReactNode; style?: StyleProp<ViewStyle> }) {
  return <View style={[styles.panel, style]}>{children}</View>;
}

const styles = StyleSheet.create({
  button: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    minHeight: 44,
    paddingHorizontal: 16,
    borderRadius: 4,
    borderWidth: 1,
    borderColor: color.line,
  },
  solid: { backgroundColor: color.text, borderColor: color.text },
  plain: { borderColor: 'transparent', paddingHorizontal: 8 },
  pressed: { opacity: 0.65 },
  buttonText: { fontFamily: font.bold, fontSize: 17, color: color.text },
  iconButton: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center', borderRadius: 4 },
  narrow: { width: 32 },
  field: {
    fontFamily: font.body,
    fontSize: 18,
    color: color.text,
    backgroundColor: color.field,
    borderWidth: 1,
    borderColor: color.line,
    borderRadius: 4,
    paddingHorizontal: 12,
    paddingVertical: 10,
    minHeight: 46,
  },
  panel: { backgroundColor: color.panel, borderRadius: 6 },
});
