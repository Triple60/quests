import { ComponentRef, useMemo, useRef } from 'react';
import { PanResponder, Platform, StyleProp, View, ViewStyle } from 'react-native';

import { color } from '@/theme';

import { Glyph } from './Icons';

type Props = {
  onStart: () => void;
  /** Distance moved so far, including any scrolling along the way. */
  onMove: (dy: number) => void;
  onEnd: () => void;
  tint?: string;
  style?: StyleProp<ViewStyle>;
};

const EDGE = 48;

const web = (
  Platform.OS === 'web'
    ? { onMouseDown: (e: { preventDefault: () => void }) => e.preventDefault(), title: 'Drag to reorder' }
    : {}
) as object;

const webStyle = (
  Platform.OS === 'web' ? { cursor: 'grab', touchAction: 'none', userSelect: 'none' } : {}
) as ViewStyle;

function scroller(node: HTMLElement | null) {
  for (let el = node?.parentElement; el; el = el.parentElement) {
    if (el.scrollHeight > el.clientHeight && /auto|scroll/.test(getComputedStyle(el).overflowY)) return el;
  }
  return null;
}

/** Drag by mouse or finger. The keyboard has its own way of doing the same. */
export function DragHandle(props: Props) {
  const latest = useRef(props);
  latest.current = props;
  const node = useRef<ComponentRef<typeof View>>(null);

  const pan = useMemo(() => {
    let pane: HTMLElement | null = null;
    let startScroll = 0;
    let dy = 0;
    let pointerY = 0;
    let frame = 0;

    const report = () => latest.current.onMove(dy + (pane ? pane.scrollTop - startScroll : 0));

    // Holding a row near the top or bottom scrolls the pane along.
    const follow = () => {
      if (!pane) return;
      const box = pane.getBoundingClientRect();
      const speed = pointerY < box.top + EDGE ? -8 : pointerY > box.bottom - EDGE ? 8 : 0;
      if (speed) {
        pane.scrollTop += speed;
        report();
      }
      frame = requestAnimationFrame(follow);
    };
    const end = () => {
      cancelAnimationFrame(frame);
      latest.current.onEnd();
    };

    return PanResponder.create({
      onStartShouldSetPanResponder: () => true,
      onPanResponderTerminationRequest: () => false,
      onPanResponderGrant: (e) => {
        dy = 0;
        pointerY = e.nativeEvent.pageY;
        if (Platform.OS === 'web') {
          pane = scroller(node.current as unknown as HTMLElement);
          startScroll = pane?.scrollTop ?? 0;
          frame = requestAnimationFrame(follow);
        }
        latest.current.onStart();
      },
      onPanResponderMove: (_, gesture) => {
        dy = gesture.dy;
        pointerY = gesture.moveY;
        report();
      },
      onPanResponderRelease: end,
      onPanResponderTerminate: end,
    });
  }, []);

  return (
    <View
      ref={node}
      testID="drag-handle"
      aria-hidden
      {...web}
      {...pan.panHandlers}
      style={[{ width: 36, height: 44, alignItems: 'center', justifyContent: 'center' }, webStyle, props.style]}>
      <Glyph name="grip" color={props.tint ?? color.muted} />
    </View>
  );
}
