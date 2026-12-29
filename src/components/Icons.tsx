import Svg, { Path } from 'react-native-svg';

import { Tab } from '@/quests/types';

type IconProps = { size?: number; color: string };

const line = { fill: 'none', strokeWidth: 1.8, strokeLinecap: 'round', strokeLinejoin: 'round' } as const;

/** Main: a peak. Side: a fork in the path. Completed: a stacked cairn. */
export function TabIcon({ tab, size = 22, color }: IconProps & { tab: Tab }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      {tab === 'main' && <Path {...line} stroke={color} d="M2.5 19.5L10 5l4 7.5 2-3 5.5 10zM7.6 9.8l2.2 1.7 2-1.9" />}
      {tab === 'side' && <Path {...line} stroke={color} d="M12 21v-6.5M12 14.5C12 9 6 10.500 6 4.500M12 14.500C12 9 18 10.500 18 4.500M3.500 7L6 4.200 8.500 7M15.500 7L18 4.200 20.500 7" />}
      {tab === 'completed' && (
        <Path
          {...line}
          stroke={color}
          d="M4 20.500c-1.500-2.500 0-5 3-5h10c3 0 4.500 2.500 3 5zM7 15.500c-1.300-2.400 0-4.500 2.300-4.500h5.400c2.300 0 3.600 2.100 2.300 4.500M9.500 11c-1.500-2.500-.5-5.500 2.500-5.500s4 3 2.500 5.500"
        />
      )}
    </Svg>
  );
}

export function Lantern({ size = 20, color }: IconProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      <Path {...line} stroke={color} d="M8 7.500C8 1.500 16 1.500 16 7.500M6.500 8h11M7.500 8.500L6.500 19h11l-1-10.500M5.500 21.500h13" />
      <Path fill={color} d="M12 10.500c2 2.300 2.600 3.300 2.600 4.500a2.600 2.600 0 0 1-5.200 0c0-1.200.600-2.200 2.600-4.500z" />
    </Svg>
  );
}

const glyphs = {
  back: 'M14.500 5l-7 7 7 7',
  up: 'M6 14.500l6-6 6 6',
  close: 'M6 6l12 12M18 6L6 18',
  plus: 'M12 5v14M5 12h14',
  check: 'M5 12.500l4.500 4.500L19 7',
};

export function Glyph({ name, size = 20, color }: IconProps & { name: keyof typeof glyphs }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      <Path {...line} strokeWidth={2.2} stroke={color} d={glyphs[name]} />
    </Svg>
  );
}

