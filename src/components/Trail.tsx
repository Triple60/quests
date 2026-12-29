import { ComponentRef, useRef, useState } from 'react';
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import Svg, { Circle, Path } from 'react-native-svg';

import { useQuests } from '@/quests/store';
import { nextObjective, Quest } from '@/quests/types';
import { color, font } from '@/theme';

import { Glyph } from './Icons';
import { Button, Field } from './ui';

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
        <Path fill="none" {...paint(walkedIn)} d={`M${edge} 0C${edge} ${NODE_Y / 2} ${x} ${NODE_Y / 2} ${x} ${NODE_Y}`} />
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

/** Objectives as waypoints on a trail; the next one to reach is lit. */
export function Trail({ quest }: { quest: Quest }) {
  const { dispatch } = useQuests();
  const [heights, setHeights] = useState<Record<string, number>>({});
  const [adding, setAdding] = useState(false);
  const [text, setText] = useState('');
  const input = useRef<ComponentRef<typeof TextInput>>(null);
  const items = quest.objectives;
  const next = nextObjective(quest);
  const open = quest.completedAt === null;

  const submit = () => {
    const trimmed = text.trim();
    if (trimmed) dispatch({ type: 'addObjective', id: quest.id, text: trimmed });
    setText('');
  };

  return (
    <View>
      {items.map((o, i) => {
        const height = heights[o.id] ?? 48;
        const lit = open && o.id === next?.id;
        const x = nodeX(i);
        return (
          <Pressable
            key={o.id}
            role="checkbox"
            aria-checked={o.done}
            aria-label={o.text}
            disabled={!open}
            onPress={() => dispatch({ type: 'toggleObjective', id: quest.id, objectiveId: o.id })}
            onLayout={(e) => {
              const h = e.nativeEvent.layout.height;
              setHeights((all) => (all[o.id] === h ? all : { ...all, [o.id]: h }));
            }}
            style={({ pressed }) => [styles.row, pressed && { opacity: 0.7 }]}>
            <Svg width={WIDTH} height={height} style={styles.path}>
              <Segment
                index={i}
                last={i === items.length - 1}
                height={height}
                walkedIn={i > 0 && items[i - 1].done && o.done}
                walkedOut={o.done && !!items[i + 1]?.done}
              />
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
            <Text style={[styles.text, o.done && styles.done, lit && styles.next]}>{o.text}</Text>
          </Pressable>
        );
      })}

      {open &&
        (adding ? (
          <View style={styles.addRow}>
            <Field
              ref={input}
              autoFocus
              value={text}
              onChangeText={setText}
              onSubmitEditing={submit}
              submitBehavior="submit"
              returnKeyType="done"
              placeholder="What comes next?"
              aria-label="New objective"
              style={{ flex: 1 }}
            />
            <Button
              label={text.trim() ? 'Add' : 'Done'}
              onPress={() => {
                if (text.trim()) {
                  submit();
                  input.current?.focus();
                } else setAdding(false);
              }}
            />
          </View>
        ) : (
          <Button
            label="Add an objective"
            tone="plain"
            icon={<Glyph name="plus" size={18} color={color.lantern} />}
            onPress={() => setAdding(true)} style={styles.add} />
        ))}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', minHeight: 50, paddingLeft: WIDTH + 6 },
  path: { position: 'absolute', left: 0, top: 0 },
  text: { flex: 1, fontFamily: font.body, fontSize: 19, lineHeight: 25, color: color.text, paddingTop: 11, paddingBottom: 12 },
  done: { color: color.muted },
  next: { fontFamily: font.bold },
  addRow: { flexDirection: 'row', gap: 8, marginTop: 10 },
  add: { alignSelf: 'flex-start', marginTop: 6 },
});
