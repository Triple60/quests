import { Platform, TextStyle } from 'react-native';

export const color = {
  ground: '#12363D',
  panel: 'rgba(13, 40, 46, 0.93)',
  panelDeep: '#0A2329',
  panelSolid: '#143A41',
  field: 'rgba(5, 24, 28, 0.45)',
  line: 'rgba(222, 235, 226, 0.20)',
  text: '#F1F5EC',
  muted: '#B4CBC4',
  /** Completed quests. */
  faded: '#809C96',
  ink: '#10313A',
  inkMuted: '#41626A',
  lantern: '#F6C667',
  danger: '#FFB4A2',
};

export const font = {
  title: 'Grenze_600SemiBold',
  body: 'AlegreyaSans_400Regular',
  medium: 'AlegreyaSans_500Medium',
  bold: 'AlegreyaSans_700Bold',
};

/** Two-pane layout from this width up. */
export const WIDE = 860;

/** From here a quest's comments sit beside its objectives. */
export const EXTRA_WIDE = 1700;

const clamp = (low: number, value: number, high: number) => Math.round(Math.min(high, Math.max(low, value)));

/** The list pane and margins grow with the window, within reason. */
export const sideWidth = (window: number) => clamp(380, window * 0.3, 600);
export const margin = (window: number) => (window >= WIDE ? clamp(28, window * 0.025, 72) : 12);

/** Our own focus border replaces the browser outline on text fields. */
export const noOutline = (Platform.OS === 'web' ? { outlineStyle: 'none' } : {}) as TextStyle;

/** Lets text areas grow with their content on web; native does so already. */
export const growWithText = (Platform.OS === 'web' ? { fieldSizing: 'content' } : {}) as TextStyle;
