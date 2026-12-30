import { useState } from 'react';
import { Platform, Pressable, StyleSheet, Text, View, ViewStyle } from 'react-native';
import Svg, { Circle, Path } from 'react-native-svg';

import { useQuests } from '@/quests/store';
import { nextObjective, Objective, Quest } from '@/quests/types';
import { color, font } from '@/theme';

import { DragHandle } from './DragHandle';
import { Glyph } from './Icons';
import { InlineEdit } from './InlineEdit';
import { canHover, Reveal, Revealed } from './Reveal';
import { Button, IconButton } from './ui';

const WIDTH = 56;
const NODE_Y = 24;
/** The path sways from side to side as it goes down. */
const nodeX = (i: number) => (i % 2 === 0 ? 18 : 36);

type SegmentProps = { index: number; last: boolean; height: number; walkedIn: boolean; walkedOut: boolean };

function Segment({ index, last, height, walkedIn, walkedOut }: SegmentProps) {
  const x = nodeX(index);
  const edge = (nodeX(0) + nodeX(1)) / 2;
  const reach = height - NODE_Y;
  const paint = (walked: boolean) =>
    walked
      ? { stroke: color.text, strokeWidth: 2.5 }
      : { stroke: color.muted, strokeWidth: 2, strokeDasharray: '2 7', strokeLinecap: 'round' as const };
  return (
    <>
      {index > 0 && (
        <Path
          fill="none"
          {...paint(walkedIn)}
          d={`M${edge} 0C${edge} ${NODE_Y / 2} ${x} ${NODE_Y / 2} ${x} ${NODE_Y}`}
        />
      )}
      {!last && (
        <Path
          fill="none"
          {...paint(walkedOut)}
          d={`M${x} ${NODE_Y}C${x} ${NODE_Y + reach * 0.5} ${edge} ${NODE_Y + reach * 0.5} ${edge} ${height}`}
        />
      )}
    </>
  );
}

/** Arrows that move an objective along the trail. */
function Shift({ quest, index }: { quest: Quest; index: number }) {
  const { dispatch } = useQuests();
  const { id: objectiveId, text } = quest.objectives[index];
  const arrow = (by: 1 | -1, possible: boolean) =>
    possible && (
      <IconButton
        keepFocus
        narrow
        label={`Move ${by < 0 ? 'up' : 'down'}: ${text}`}
        onPress={() => dispatch({ type: 'shiftObjective', id: quest.id, objectiveId, by })}>
        <Glyph name={by < 0 ? 'up' : 'down'} color={color.muted} />
      </IconButton>
    );
  return (
    <>
      {arrow(-1, index > 0)}
      {arrow(1, index < quest.objectives.length - 1)}
    </>
  );
}

function Delete({ quest, objective }: { quest: Quest; objective: Objective }) {
  const { removeObjective } = useQuests();
  return (
    <IconButton
      keepFocus
      narrow
      label={`Delete objective: ${objective.text}`}
      onPress={() => removeObjective(quest, objective)}>
      <Glyph name="trash" color={color.muted} />
    </IconButton>
  );
}

type Drag = { id: string; dy: number } | null;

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

/** Objectives as waypoints on a trail; the next one to reach is lit. */
export function Trail({ quest, onDragging }: { quest: Quest; onDragging: (dragging: boolean) => void }) {
  const { dispatch, editing, edit, stopEditing } = useQuests();
  const [heights, setHeights] = useState<Record<string, number>>({});
  const [drag, setDrag] = useState<Drag>(null);
  const items = quest.objectives;
  const heightOf = (o: Objective) => heights[o.id] ?? 50;
  const from = drag ? items.findIndex((o) => o.id === drag.id) : -1;
  const to = drag ? dropIndex(items.map(heightOf), from, drag.dy) : -1;

  const drop = () => {
    if (drag && to !== from) dispatch({ type: 'placeObjective', id: quest.id, objectiveId: drag.id, index: to });
    setDrag(null);
    onDragging(false);
  };

  /** Where a row sits while something is being dragged past it. */
  const offset = (i: number) => {
    if (!drag || from < 0) return 0;
    if (i === from) return drag.dy;
    if (i > from && i <= to) return -heightOf(items[from]);
    if (i < from && i >= to) return heightOf(items[from]);
    return 0;
  };

  const next = quest.completedAt ? undefined : nextObjective(quest);

  return (
    <View>
      {items.map((o, i) => {
        const height = heightOf(o);
        const lit = o.id === next?.id;
        const x = nodeX(i);
        const editingThis = editing?.at === 'objective' && editing.id === o.id;
        return (
          <Reveal
            key={o.id}
            onLayout={(e) => {
              const h = e.nativeEvent.layout.height;
              setHeights((all) => (all[o.id] === h ? all : { ...all, [o.id]: h }));
            }}
            shown={drag ? drag.id === o.id : undefined}
            style={[
              styles.row,
              drag && { transform: [{ translateY: offset(i) }] },
              drag && (drag.id === o.id ? styles.lifted : makeWay),
            ]}>
            <Pressable
              role="checkbox"
              aria-checked={o.done}
              aria-label={o.text}
              onPress={() => dispatch({ type: 'toggleObjective', id: quest.id, objectiveId: o.id })}
              style={({ pressed }) => [styles.check, !editingThis && styles.checkFill, pressed && { opacity: 0.7 }]}>
              <Svg width={WIDTH} height={height} style={styles.path}>
                {!drag && (
                  <Segment
                    index={i}
                    last={i === items.length - 1}
                    height={height}
                    walkedIn={i > 0 && items[i - 1].done && o.done}
                    walkedOut={o.done && !!items[i + 1]?.done}
                  />
                )}
                {lit && <Circle cx={x} cy={NODE_Y} r={16} fill={color.lantern} opacity={0.28} />}
                <Circle
                  cx={x}
                  cy={NODE_Y}
                  r={10}
                  fill={o.done ? color.text : lit ? color.lantern : color.panelSolid}
                  stroke={o.done ? color.text : lit ? color.lantern : color.muted}
                  strokeWidth={2}
                />
                {o.done && (
                  <Path
                    d={`M${x - 4.5} ${NODE_Y + 0.5}l3 3.200 6-6.700`}
                    fill="none"
                    stroke={color.ink}
                    strokeWidth={2.4}
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                )}
              </Svg>
              {!editingThis && <Text style={[styles.text, o.done && styles.done, lit && styles.next]}>{o.text}</Text>}
            </Pressable>

            {editingThis ? (
              <>
                <InlineEdit
                  label="Objective"
                  initial={o.text}
                  onSave={(text) => dispatch({ type: 'editObjective', id: quest.id, objectiveId: o.id, text })}
                  onClose={() => stopEditing('objective', o.id)}
                  // A text box won't shrink to make room for the buttons unless told to.
                  style={{ flex: 1, minWidth: 0 }}
                />
                <Shift quest={quest} index={i} />
                <Delete quest={quest} objective={o} />
              </>
            ) : (
              <Revealed style={{ marginTop: 2 }}>
                <View style={styles.controls}>
                  <IconButton label={`Edit objective: ${o.text}`} onPress={() => edit({ at: 'objective', id: o.id })}>
                    <Glyph name="quill" size={20} color={color.lantern} />
                  </IconButton>
                  {/* On touch screens these would crowd the text, so they wait for editing. */}
                  {canHover() && <Shift quest={quest} index={i} />}
                  {items.length > 1 && (
                    <DragHandle
                      onStart={() => {
                        setDrag({ id: o.id, dy: 0 });
                        onDragging(true);
                      }}
                      onMove={(dy) => setDrag({ id: o.id, dy })}
                      onEnd={drop}
                    />
                  )}
                  {canHover() && <Delete quest={quest} objective={o} />}
                </View>
              </Revealed>
            )}
          </Reveal>
        );
      })}

      {editing?.at === 'newObjective' ? (
        <InlineEdit
          repeat
          label="New objective"
          placeholder="Next objective"
          onSave={(text) => dispatch({ type: 'addObjective', id: quest.id, text })}
          onClose={() => stopEditing('newObjective')}
          style={styles.newField}
        />
      ) : (
        <Button
          label="Add an objective"
          tone="plain"
          icon={<Glyph name="plus" size={18} color={color.lantern} />}
          onPress={() => edit({ at: 'newObjective' })}
          style={styles.add}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'flex-start', minHeight: 50 },
  lifted: { zIndex: 1, backgroundColor: color.panelSolid, borderRadius: 4 },
  check: { alignSelf: 'stretch', minHeight: 50, paddingLeft: WIDTH + 6 },
  checkFill: { flexShrink: 1 },
  path: { position: 'absolute', left: 0, top: 0 },
  text: { fontFamily: font.body, fontSize: 19, lineHeight: 25, color: color.text, paddingTop: 11, paddingBottom: 12 },
  done: { color: color.muted },
  next: { fontFamily: font.bold },
  controls: { flexDirection: 'row' },
  newField: { marginTop: 8, marginLeft: WIDTH + 6 },
  add: { alignSelf: 'flex-start', marginTop: 6 },
});
