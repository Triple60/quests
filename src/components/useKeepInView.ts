import { ComponentRef, useEffect, useRef } from 'react';
import { Platform, Pressable } from 'react-native';

/** Scrolls a list row into view when it becomes current, or moves while current. Web only. */
export function useKeepInView(current: boolean, position = '') {
  const ref = useRef<ComponentRef<typeof Pressable>>(null);
  useEffect(() => {
    if (current && Platform.OS === 'web') {
      (ref.current as unknown as HTMLElement | null)?.scrollIntoView({ block: 'nearest' });
    }
  }, [current, position]);
  return ref;
}
