import { useState } from 'react';
import { LayoutChangeEvent, Platform, StyleSheet, ViewStyle } from 'react-native';

import { color } from '@/theme';

type Options = {
  /** Space between rows. */
  gap?: number;
  onPlace: (id: string, index: number) => void;
  onDragging?: (dragging: boolean) => void;
};

/** The place a row would land after being dragged by `dy`. */
function dropIndex(heights: number[], from: number, dy: number) {
  if (from < 0) return from;
  let to = from;
  // Pass a neighbour once more than half of it has been covered.
  for (let i = from + 1, edge = 0; i < heights.length; edge += heights[i++]) if (dy > edge + heights[i] / 2) to = i;
  for (let i = from - 1, edge = 0; i >= 0; edge += heights[i--]) if (-dy > edge + heights[i] / 2) to = i;
  return to;
}

const makeWay = (
  Platform.OS === 'web' ? { transitionProperty: 'transform', transitionDuration: '140ms' } : {}
) as ViewStyle;

/** Lets the rows of a list be dragged into another order. Give each row `row(id)` and its handle `handle(id)`. */
export function useReorder(ids: string[], { gap = 0, onPlace, onDragging }: Options) {
  const [heights, setHeights] = useState<Record<string, number>>({});
  const [drag, setDrag] = useState<{ id: string; dy: number } | null>(null);

  const heightOf = (id: string) => heights[id] ?? 50;
  const from = drag ? ids.indexOf(drag.id) : -1;
  const steps = ids.map((id) => heightOf(id) + gap);
  const to = drag ? dropIndex(steps, from, drag.dy) : -1;

  /** Where a row sits while something is being dragged past it. */
  const offset = (i: number) => {
    if (!drag || from < 0 || i < 0) return 0;
    if (i === from) return drag.dy;
    if (i > from && i <= to) return -steps[from];
    if (i < from && i >= to) return steps[from];
    return 0;
  };

  return {
    dragging: !!drag,
    heightOf,
    row: (id: string) => ({
      onLayout: (e: LayoutChangeEvent) => {
        const { height } = e.nativeEvent.layout;
        setHeights((all) => (all[id] === height ? all : { ...all, [id]: height }));
      },
      /** While dragging, only the dragged row shows its controls. */
      shown: drag ? drag.id === id : undefined,
      style: drag && [
        { transform: [{ translateY: offset(ids.indexOf(id)) }] },
        drag.id === id ? styles.lifted : makeWay,
      ],
    }),
    handle: (id: string) => ({
      onStart: () => {
        setDrag({ id, dy: 0 });
        onDragging?.(true);
      },
      onMove: (dy: number) => setDrag({ id, dy }),
      onEnd: () => {
        if (drag && from >= 0 && to !== from) onPlace(drag.id, to);
        setDrag(null);
        onDragging?.(false);
      },
    }),
  };
}

const styles = StyleSheet.create({
  lifted: { zIndex: 1, backgroundColor: color.panelSolid, borderRadius: 4 },
});
