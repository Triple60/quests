import Svg, { Path } from 'react-native-svg';

import { QuestKind } from '@/quests/types';

type IconProps = { size?: number; color: string };

const line = { fill: 'none', strokeWidth: 1.8, strokeLinecap: 'round', strokeLinejoin: 'round' } as const;

/** Main: straight ahead. Side: a branch, as in Git. */
export function TabIcon({ tab, size = 22, color }: IconProps & { tab: QuestKind }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      {tab === 'main' && <Path {...line} stroke={color} d="M12 20.500V4M5.500 10.500L12 4l6.500 6.500" />}
      {tab === 'side' && (
        <Path
          {...line}
          stroke={color}
          d="M6.500 8.500v7M17.500 9.500c0 3.500-2.500 4-5.500 4.200C8.500 13.900 7 14.300 6.500 15.500M6.500 3.500a2.500 2.500 0 1 0 0 5 2.500 2.500 0 1 0 0-5M17.500 4.500a2.500 2.500 0 1 0 0 5 2.500 2.500 0 1 0 0-5M6.500 15.500a2.500 2.500 0 1 0 0 5 2.500 2.500 0 1 0 0-5"
        />
      )}
    </Svg>
  );
}

export function Lantern({ size = 20, color }: IconProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      <Path
        {...line}
        stroke={color}
        d="M8 7.500C8 1.500 16 1.500 16 7.500M6.500 8h11M7.500 8.500L6.500 19h11l-1-10.500M5.500 21.500h13"
      />
      <Path
        fill={color}
        d="M12 10.500c2 2.300 2.600 3.300 2.600 4.500a2.600 2.600 0 0 1-5.200 0c0-1.200.600-2.200 2.600-4.500z"
      />
    </Svg>
  );
}

const glyphs = {
  back: 'M14.500 5l-7 7 7 7',
  up: 'M6 14.500l6-6 6 6',
  down: 'M6 9.500l6 6 6-6',
  close: 'M6 6l12 12M18 6L6 18',
  trash: 'M4.500 6.500h15M9 6.500V4h6v2.500M6.500 6.500L7.500 20h9l1-13.500M10.200 10.500v5.500M13.800 10.500v5.500',
  plus: 'M12 5v14M5 12h14',
  search: 'M10.500 4a6.500 6.500 0 1 0 0 13 6.500 6.500 0 1 0 0-13M15.300 15.300L20.500 20.500',
  cloudGood:
    'M7 18.500a4.500 4.500 0 0 1-.600-8.960A6 6 0 0 1 18 9.900a4.350 4.350 0 0 1-.500 8.600zM9.300 13.300l2 2 3.600-3.700',
  cloudWaiting:
    'M7 18.500a4.500 4.500 0 0 1-.600-8.960A6 6 0 0 1 18 9.900a4.350 4.350 0 0 1-.500 8.600zM9 13.500h.01M12 13.500h.01M15 13.500h.01',
  cloudTrouble:
    'M7 18.500a4.500 4.500 0 0 1-.600-8.960A6 6 0 0 1 18 9.900a4.350 4.350 0 0 1-.500 8.600zM12 9.800v3.200M12 15.700h.01',
  cloudOff: 'M7 18.500a4.500 4.500 0 0 1-.600-8.960A6 6 0 0 1 18 9.900a4.350 4.350 0 0 1-.500 8.600zM4 4l16.500 16.500',
  grip: 'M9 6h.01M15 6h.01M9 12h.01M15 12h.01M9 18h.01M15 18h.01',
  quill:
    'M3.500 21C6.500 15.500 10.500 11 15.500 8M6.300 16.600C5.500 9 11 3.200 21 3c-.3 3-1.200 5.500-2.700 7.500l-3 .3 1.200 1.700c-2.600 2.800-6 4.200-10.200 4.100',
  gear: 'M10.3 5.6L10.4 2.7L13.6 2.7L13.7 5.6L15.3 6.3L17.4 4.3L19.7 6.6L17.7 8.7L18.4 10.3L21.3 10.4L21.3 13.6L18.4 13.7L17.7 15.3L19.7 17.4L17.4 19.7L15.3 17.7L13.7 18.4L13.6 21.3L10.4 21.3L10.3 18.4L8.7 17.7L6.6 19.7L4.3 17.4L6.3 15.3L5.6 13.7L2.7 13.6L2.7 10.4L5.6 10.3L6.3 8.7L4.3 6.6L6.6 4.3L8.7 6.3zM12 9a3 3 0 1 0 0 6 3 3 0 1 0 0-6',
  check: 'M5 12.500l4.500 4.500L19 7',
};

export function Glyph({ name, size = 20, color }: IconProps & { name: keyof typeof glyphs }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      <Path
        {...line}
        strokeWidth={
          name === 'grip'
            ? 3
            : name === 'quill' || name === 'trash' || name === 'gear' || name.startsWith('cloud')
              ? 1.7
              : 2.2
        }
        stroke={color}
        d={glyphs[name]}
      />
    </Svg>
  );
}
