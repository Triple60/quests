import { ReactNode } from 'react';
import { StyleSheet, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { color, margin } from '@/theme';

import { Landscape } from './Landscape';

type Props = { children: ReactNode; wide?: boolean; /** Runs edge to edge along the bottom. */ footer?: ReactNode };

export function Screen({ children, wide, footer }: Props) {
  const insets = useSafeAreaInsets();
  const edge = margin(useWindowDimensions().width);
  return (
    <View style={styles.fill}>
      <Landscape />
      <View
        style={[
          styles.body,
          {
            gap: wide ? 16 : 10,
            paddingTop: insets.top + (wide ? 22 : 8),
            paddingBottom: Math.max(footer ? 0 : insets.bottom, footer ? 14 : wide ? 28 : 12),
            paddingLeft: insets.left + edge,
            paddingRight: insets.right + edge,
          },
        ]}>
        {children}
      </View>
      {footer}
    </View>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1, backgroundColor: color.ground },
  body: { flex: 1 },
});
