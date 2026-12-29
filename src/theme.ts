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

/** Our own focus border replaces the browser outline on text fields. */
export const noOutline = (Platform.OS === 'web' ? { outlineStyle: 'none' } : {}) as TextStyle;

/** Lets text areas grow with their content on web; native does so already. */
export const growWithText = (Platform.OS === 'web' ? { fieldSizing: 'content' } : {}) as TextStyle;
