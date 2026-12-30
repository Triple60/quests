import { ComponentRef, createContext, ReactNode, useContext, useEffect, useRef, useState } from 'react';
import { Platform, StyleProp, View, ViewProps, ViewStyle } from 'react-native';

const Shown = createContext(true);

/** Touch screens have no hover, so controls stay visible there, only fainter. */
export const canHover = () =>
  Platform.OS === 'web' && typeof window !== 'undefined' && matchMedia('(hover: hover)').matches;

/** Shows its <Revealed> controls while hovered or focused by keyboard, unless `shown` decides. */
export function Reveal({ children, shown, ...props }: ViewProps & { children: ReactNode; shown?: boolean }) {
  const [hovered, setHovered] = useState(false);
  const [focused, setFocused] = useState(false);
  const box = useRef<ComponentRef<typeof View>>(null);

  // A focused control that disappears doesn't always say it lost focus.
  useEffect(() => {
    if (focused && !(box.current as unknown as HTMLElement | null)?.contains(document.activeElement)) setFocused(false);
  });

  const web = {
    onMouseEnter: () => setHovered(true),
    onMouseLeave: () => setHovered(false),
    onFocus: (e: { target: Element }) => setFocused(e.target.matches(':focus-visible:not(input, textarea)')),
    onBlur: () => setFocused(false),
  };
  return (
    <Shown.Provider value={shown ?? (hovered || focused)}>
      <View ref={box} {...props} {...((Platform.OS === 'web' ? web : {}) as object)}>
        {children}
      </View>
    </Shown.Provider>
  );
}

const lessMotion = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

/** Fades and slides in from the left. Hidden by opacity rather than removed, so Tab can still reach it. */
export function Revealed({ children, style }: { children: ReactNode; style?: StyleProp<ViewStyle> }) {
  const shown = useContext(Shown);
  if (!canHover()) return <View style={[{ opacity: 0.55 }, style]}>{children}</View>;

  const slide = !shown && !lessMotion() ? -12 : 0;
  const transition = {
    transitionProperty: 'opacity, transform',
    transitionDuration: '180ms',
    transitionTimingFunction: 'ease-out',
  } as ViewStyle;
  return (
    <View style={[{ opacity: Number(shown), transform: [{ translateX: slide }] }, transition, style]}>{children}</View>
  );
}
