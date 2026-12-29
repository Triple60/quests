import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import { Result, words } from '@/quests/search';
import { useQuests } from '@/quests/store';
import { Quest } from '@/quests/types';
import { color, font } from '@/theme';

import { Glyph, TabIcon } from './Icons';
import { Field, IconButton } from './ui';
import { useKeepInView } from './useKeepInView';

/** Takes the place of the quest list while searching. */
export function Search({ highlight, onOpen }: { highlight: boolean; onOpen: (quest: Quest) => void }) {
  const { search, setSearch, results, stepResult, selected } = useQuests();
  const query = search?.query ?? '';

  return (
    <>
      <View style={styles.bar}>
        <Glyph name="search" size={20} color={color.muted} />
        <Field
          autoFocus
          value={query}
          onChangeText={(text) => setSearch({ query: text, index: 0 })}
          placeholder="Search quests"
          aria-label="Search quests"
          returnKeyType="search"
          onSubmitEditing={() => highlight && results.length > 0 && selected && onOpen(selected)}
          onKeyPress={(e) => {
            const { key } = e.nativeEvent;
            if (key === 'Escape') setSearch(null);
            else if (key === 'ArrowDown' || key === 'ArrowUp') {
              e.preventDefault();
              stepResult(key === 'ArrowDown' ? 1 : -1);
            }
          }}
          style={styles.field}
        />
        <IconButton label="Close search" onPress={() => setSearch(null)}>
          <Glyph name="close" color={color.muted} />
        </IconButton>
      </View>
      <ScrollView style={{ flex: 1 }} contentContainerStyle={styles.list} keyboardShouldPersistTaps="handled">
        {results.length === 0 && (
          <Text role="status" style={styles.empty}>
            {query.trim() ? `Nothing matches “${query.trim()}”.` : 'Search titles, objectives and comments.'}
          </Text>
        )}
        {results.map((result) => (
          <Row
            key={result.quest.id}
            result={result}
            query={query}
            on={highlight && result.quest.id === selected?.id}
            onOpen={onOpen}
          />
        ))}
      </ScrollView>
    </>
  );
}

type RowProps = { result: Result; query: string; on: boolean; onOpen: (quest: Quest) => void };

function Row({ result: { quest, snippet }, query, on, onOpen }: RowProps) {
  const ref = useKeepInView(on);
  const quiet = on ? color.inkMuted : color.muted;
  const title = on ? color.ink : quest.completedAt ? color.faded : color.text;
  return (
    <Pressable
      ref={ref}
      role="button"
      aria-current={on ? 'true' : undefined}
      onPress={() => onOpen(quest)}
      style={({ pressed }) => [styles.row, on && styles.rowOn, pressed && { opacity: 0.75 }]}>
      <View role="img" aria-label={quest.kind === 'main' ? 'Main quest' : 'Side quest'} style={styles.kind}>
        <TabIcon tab={quest.kind} size={18} color={quiet} />
      </View>
      <View style={{ flex: 1 }}>
        <Text style={[styles.title, { color: title }]}>
          <Marked text={quest.title} query={query} on={on} />
        </Text>
        {snippet && (
          <Text numberOfLines={3} style={[styles.snippet, { color: quiet }]}>
            <Marked text={snippet.text} query={query} on={on} />
          </Text>
        )}
      </View>
      {quest.completedAt && (
        <View role="img" aria-label="Completed">
          <Glyph name="check" size={20} color={quiet} />
        </View>
      )}
    </Pressable>
  );
}

/** Text with the searched words picked out. */
function Marked({ text, query, on }: { text: string; query: string; on: boolean }) {
  const wanted = words(query).map((w) => w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'));
  if (!wanted.length) return text;
  return text.split(new RegExp(`(${wanted.join('|')})`, 'gi')).map((part, i) =>
    i % 2 ? (
      <Text key={i} style={on ? styles.markOn : styles.mark}>
        {part}
      </Text>
    ) : (
      part
    ),
  );
}

const styles = StyleSheet.create({
  bar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    minHeight: 55,
    paddingLeft: 18,
    paddingRight: 6,
    borderBottomWidth: 1,
    borderBottomColor: color.line,
  },
  field: { flex: 1, minHeight: 40, paddingVertical: 6 },
  list: { padding: 10, gap: 2 },
  empty: { fontFamily: font.body, fontSize: 18, lineHeight: 26, color: color.muted, padding: 14 },
  row: { flexDirection: 'row', gap: 12, minHeight: 52, paddingHorizontal: 14, paddingVertical: 10, borderRadius: 4 },
  rowOn: { backgroundColor: color.text },
  kind: { paddingTop: 5 },
  title: { fontFamily: font.title, fontSize: 23, lineHeight: 27 },
  snippet: { fontFamily: font.body, fontSize: 17, lineHeight: 22 },
  mark: { color: color.lantern },
  markOn: { backgroundColor: color.lantern, color: color.ink },
});
