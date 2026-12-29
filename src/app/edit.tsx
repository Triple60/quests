import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, useWindowDimensions, View } from 'react-native';

import { Glyph, TabIcon } from '@/components/Icons';
import { Screen } from '@/components/Screen';
import { Button, Field, IconButton, Panel } from '@/components/ui';
import { useQuests } from '@/quests/store';
import { newId, Objective, QuestKind } from '@/quests/types';
import { color, font, WIDE } from '@/theme';

const kinds: { kind: QuestKind; label: string }[] = [
  { kind: 'main', label: 'Main quest' },
  { kind: 'side', label: 'Side quest' },
];

const close = () => (router.canGoBack() ? router.back() : router.replace('/'));

export default function Edit() {
  const params = useLocalSearchParams<{ id?: string; kind?: QuestKind }>();
  const { quests, dispatch, add, remove, select } = useQuests();
  const wide = useWindowDimensions().width >= WIDE;
  const quest = quests.find((q) => q.id === params.id);

  const [title, setTitle] = useState(quest?.title ?? '');
  const [kind, setKind] = useState<QuestKind>(quest?.kind ?? (params.kind === 'side' ? 'side' : 'main'));
  const [region, setRegion] = useState(quest?.region ?? '');
  const [story, setStory] = useState(quest?.story ?? '');
  const [objectives, setObjectives] = useState<Objective[]>(
    quest?.objectives.length ? quest.objectives : [{ id: newId(), text: '', done: false }],
  );
  const [focusId, setFocusId] = useState<string | null>(null);
  const [missingTitle, setMissingTitle] = useState(false);
  const [confirming, setConfirming] = useState(false);

  const addRow = () => {
    const id = newId();
    setFocusId(id);
    setObjectives((all) => [...all, { id, text: '', done: false }]);
  };

  const moveUp = (i: number) =>
    setObjectives((all) => {
      const next = [...all];
      [next[i - 1], next[i]] = [next[i], next[i - 1]];
      return next;
    });

  const submit = () => {
    if (!title.trim()) return setMissingTitle(true);
    const draft = {
      title: title.trim(),
      kind,
      region: region.trim(),
      story: story.trim(),
      objectives: objectives.map((o) => ({ ...o, text: o.text.trim() })).filter((o) => o.text),
    };
    if (quest) {
      dispatch({ type: 'edit', id: quest.id, draft });
      if (!quest.completedAt && kind !== quest.kind) select(quest.id);
    } else add(draft);
    close();
  };

  return (
    <Screen wide={wide} maxWidth={740}>
      <View style={styles.header}>
        <Button label="Cancel" onPress={close} style={styles.headerButton} />
        <Text role="heading" aria-level={1} style={styles.heading}>
          {quest ? 'Edit quest' : 'New quest'}
        </Text>
        <Button label={quest ? 'Save' : 'Add quest'} tone="solid" onPress={submit} />
      </View>
      <Panel style={{ flex: 1, overflow: 'hidden' }}>
        <ScrollView
          contentContainerStyle={[styles.form, wide && { padding: 32 }]}
          keyboardShouldPersistTaps="handled"
          automaticallyAdjustKeyboardInsets>
          <View>
            <Text style={styles.label}>Title</Text>
            <Field
              autoFocus={!quest}
              value={title}
              onChangeText={(text) => {
                setTitle(text);
                setMissingTitle(false);
              }}
              aria-label="Title"
              style={styles.title}
            />
            {missingTitle && (
              <Text role="alert" style={styles.error}>
                Give the quest a title before saving.
              </Text>
            )}
          </View>

          <View role="radiogroup" aria-label="Kind of quest" style={styles.kinds}>
            {kinds.map((k) => {
              const on = k.kind === kind;
              return (
                <Pressable
                  key={k.kind}
                  role="radio"
                  aria-checked={on}
                  onPress={() => setKind(k.kind)}
                  style={[styles.kind, on && styles.kindOn]}>
                  <TabIcon tab={k.kind} color={on ? color.ink : color.muted} />
                  <Text style={[styles.kindText, on && { color: color.ink }]}>{k.label}</Text>
                </Pressable>
              );
            })}
          </View>

          <View>
            <Text style={styles.label}>Region</Text>
            <Field value={region} onChangeText={setRegion} placeholder="Home, Work, Errands" aria-label="Region" />
          </View>

          <View>
            <Text style={styles.label}>Why it matters</Text>
            <Field
              multiline
              value={story}
              onChangeText={setStory}
              placeholder="A line to remind you why you took this on"
              aria-label="Why it matters"
              style={styles.story}
            />
          </View>

          <View style={{ gap: 8 }}>
            <Text style={[styles.label, { marginBottom: 0 }]}>Objectives</Text>
            {objectives.map((o, i) => (
              <View key={o.id} style={styles.objective}>
                <Field
                  autoFocus={o.id === focusId}
                  value={o.text}
                  onChangeText={(text) =>
                    setObjectives((all) => all.map((x) => (x.id === o.id ? { ...x, text } : x)))
                  }
                  onSubmitEditing={addRow}
                  submitBehavior="submit"
                  returnKeyType="next"
                  aria-label={`Objective ${i + 1}`}
                  style={{ flex: 1 }}
                />
                {i > 0 && (
                  <IconButton label={`Move objective ${i + 1} up`} onPress={() => moveUp(i)}>
                    <Glyph name="up" color={color.muted} />
                  </IconButton>
                )}
                <IconButton
                  label={`Remove objective ${i + 1}`}
                  onPress={() => setObjectives((all) => all.filter((x) => x.id !== o.id))}>
                  <Glyph name="close" color={color.muted} />
                </IconButton>
              </View>
            ))}
            <Button label="Add an objective" onPress={addRow} style={{ alignSelf: 'flex-start' }} />
          </View>

          {quest &&
            (confirming ? (
              <View style={styles.confirm}>
                <Text style={styles.confirmText}>Delete this quest and its notes?</Text>
                <Button
                  label="Delete quest"
                  tone="danger"
                  onPress={() => {
                    remove(quest);
                    router.dismissTo('/');
                  }}
                />
                <Button label="Keep it" onPress={() => setConfirming(false)} />
              </View>
            ) : (
              <Button
                label="Delete quest"
                tone="danger"
                onPress={() => setConfirming(true)}
                style={{ alignSelf: 'flex-start' }}
              />
            ))}
        </ScrollView>
      </Panel>
    </Screen>
  );
}

const styles = StyleSheet.create({
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 10 },
  headerButton: { backgroundColor: color.panel },
  heading: { fontFamily: font.title, fontSize: 28, color: color.text },
  form: { padding: 18, gap: 24 },
  label: { fontFamily: font.bold, fontSize: 17, color: color.text, marginBottom: 6 },
  title: { fontFamily: font.title, fontSize: 26, minHeight: 54 },
  story: { minHeight: 76, lineHeight: 25, textAlignVertical: 'top' },
  error: { fontFamily: font.medium, fontSize: 17, color: color.danger, marginTop: 6 },
  kinds: { flexDirection: 'row', gap: 10 },
  kind: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    minHeight: 50,
    borderWidth: 1,
    borderColor: color.line,
    borderRadius: 4,
  },
  kindOn: { backgroundColor: color.text, borderColor: color.text },
  kindText: { fontFamily: font.bold, fontSize: 18, color: color.muted },
  objective: { flexDirection: 'row', alignItems: 'center', gap: 2 },
  confirm: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 10 },
  confirmText: { fontFamily: font.medium, fontSize: 18, color: color.text },
});
