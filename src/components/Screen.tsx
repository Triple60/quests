import { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { color } from '@/theme';

import { Landscape } from './Landscape';

export function Screen({ children, wide, maxWidth = 1240 }: { children: ReactNode; wide?: boolean; maxWidth?: number }) {
  const insets = useSafeAreaInsets();
  const edge = wide ? 28 : 12;
  return (
    <View style={styles.fill}>
      <Landscape />
      <View
        style={[
          styles.body,
          {
            maxWidth,
            gap: wide ? 16 : 10,
            paddingTop: insets.top + (wide ? 22 : 8),
            paddingBottom: Math.max(insets.bottom, edge),
            paddingLeft: insets.left + edge,
            paddingRight: insets.right + edge,
          },
        ]}>
        {children}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1, backgroundColor: color.ground },
  body: { flex: 1, width: '100%', alignSelf: 'center' },
});
