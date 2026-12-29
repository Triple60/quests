import { createContext, ReactNode, useContext, useState } from 'react';
import { Platform, View, ViewProps, ViewStyle } from 'react-native';

const Shown = createContext(true);

/** Touch screens have no hover, so controls stay visible there, only fainter. */
export const canHover = () =>
  Platform.OS === 'web' && typeof window !== 'undefined' && matchMedia('(hover: hover)').matches;

/** Shows its <Revealed> controls while hovered or focused by keyboard. */
export function Reveal({ children, ...props }: ViewProps & { children: ReactNode }) {
  const [hovered, setHovered] = useState(false);
  const [focused, setFocused] = useState(false);
  const web = {
    onMouseEnter: () => setHovered(true),
    onMouseLeave: () => setHovered(false),
    onFocus: (e: { target: Element }) => setFocused(e.target.matches(':focus-visible')),
    onBlur: () => setFocused(false),
  };
  return (
    <Shown.Provider value={hovered || focused}>
      <View {...props} {...((Platform.OS === 'web' ? web : {}) as object)}>
        {children}
      </View>
    </Shown.Provider>
  );
}

const lessMotion = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

/** Fades and slides in from the left. Hidden by opacity rather than removed, so Tab can still reach it. */
export function Revealed({ children }: { children: ReactNode }) {
  const shown = useContext(Shown);
  if (!canHover()) return <View style={{ opacity: 0.55 }}>{children}</View>;

  const slide = !shown && !lessMotion() ? -12 : 0;
  const transition = {
    transitionProperty: 'opacity, transform',
    transitionDuration: '180ms',
    transitionTimingFunction: 'ease-out',
  } as ViewStyle;
  return <View style={[{ opacity: Number(shown), transform: [{ translateX: slide }] }, transition]}>{children}</View>;
}
