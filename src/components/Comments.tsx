import { useState } from 'react';
import { Platform, StyleSheet, Text, View } from 'react-native';

import { useQuests } from '@/quests/store';
import { Comment, Quest } from '@/quests/types';
import { color, font } from '@/theme';

import { Glyph } from './Icons';
import { canHover, Reveal, Revealed } from './Reveal';
import { Button, Field, IconButton } from './ui';

/** Unposted comments by quest, kept while the app is open so moving around never loses one. */
const drafts = new Map<string, string>();

/** A running log on the quest. Takes up no room until there is something in it. */
export function Comments({ quest, beside }: { quest: Quest; beside?: boolean }) {
  const { editing, edit, dispatch } = useQuests();
  const [hasDraft, setHasDraft] = useState(drafts.has(quest.id));

  return (
    <View>
      {quest.comments.length > 0 && (
        <Text role="heading" aria-level={3} style={styles.heading}>
          Comments
        </Text>
      )}
      {quest.comments.map((comment) => (
        <Entry key={comment.id} quest={quest} comment={comment} />
      ))}
      {editing?.at === 'newComment' || hasDraft ? (
        <Composer
          label="New comment"
          action="Post"
          active={editing?.at === 'newComment'}
          initial={drafts.get(quest.id) ?? ''}
          onChange={(text) => {
            if (text.trim()) drafts.set(quest.id, text);
            else drafts.delete(quest.id);
          }}
          onFocus={() => edit({ at: 'newComment' })}
          onLeave={(text) => {
            setHasDraft(!!text.trim());
            if (editing?.at === 'newComment') edit(null);
          }}
          onSubmit={(text) => {
            dispatch({ type: 'addComment', id: quest.id, text });
            drafts.delete(quest.id);
            setHasDraft(false);
            edit(null);
          }}
          onCancel={() => {
            drafts.delete(quest.id);
            setHasDraft(false);
            edit(null);
          }}
        />
      ) : (
        <Button
          label="Add a comment"
          tone="plain"
          icon={<Glyph name="plus" size={18} color={color.lantern} />}
          onPress={() => edit({ at: 'newComment' })}
          style={[styles.add, quest.comments.length === 0 && !beside && styles.addAlone]}
        />
      )}
    </View>
  );
}

function Entry({ quest, comment }: { quest: Quest; comment: Comment }) {
  const { editing, edit, stopEditing, dispatch, removeComment } = useQuests();
  const close = () => stopEditing('comment', comment.id);
  const save = (text: string) => {
    if (text !== comment.text) dispatch({ type: 'editComment', id: quest.id, commentId: comment.id, text });
    close();
  };
  const remove = (
    <IconButton keepFocus narrow label="Delete comment" onPress={() => removeComment(quest, comment)}>
      <Glyph name="close" size={18} color={color.muted} />
    </IconButton>
  );

  if (editing?.at === 'comment' && editing.id === comment.id) {
    return (
      <View style={styles.entry}>
        <Composer
          active
          label="Edit comment"
          action="Save"
          initial={comment.text}
          onLeave={(text) => (text.trim() ? save(text.trim()) : close())}
          onSubmit={save}
          onCancel={close}
          extra={
            !canHover() && (
              <Button keepFocus label="Delete" tone="danger" onPress={() => removeComment(quest, comment)} />
            )
          }
        />
      </View>
    );
  }
  return (
    <Reveal style={styles.entry}>
      <View style={styles.meta}>
        <Text style={styles.time}>
          {when(comment.createdAt)}
          {comment.editedAt ? ', edited' : ''}
        </Text>
        <Revealed>
          <View style={styles.controls}>
            <IconButton narrow label="Edit comment" onPress={() => edit({ at: 'comment', id: comment.id })}>
              <Glyph name="quill" size={18} color={color.lantern} />
            </IconButton>
            {canHover() && remove}
          </View>
        </Revealed>
      </View>
      <Text selectable style={styles.text}>
        {comment.text}
      </Text>
    </Reveal>
  );
}

type ComposerProps = {
  label: string;
  action: string;
  active: boolean;
  initial: string;
  onChange?: (text: string) => void;
  onFocus?: () => void;
  onLeave: (text: string) => void;
  onSubmit: (text: string) => void;
  onCancel: () => void;
  extra?: React.ReactNode;
};

function Composer({
  label,
  action,
  active,
  initial,
  onChange,
  onFocus,
  onLeave,
  onSubmit,
  onCancel,
  extra,
}: ComposerProps) {
  const [text, setText] = useState(initial);
  const submit = () => (text.trim() ? onSubmit(text.trim()) : onCancel());

  return (
    <View style={styles.composer}>
      <Field
        multiline
        autoFocus={active}
        value={text}
        onChangeText={(next) => {
          setText(next);
          onChange?.(next);
        }}
        onFocus={(e) => {
          if (Platform.OS === 'web') toEnd(e.target as unknown as HTMLTextAreaElement);
          onFocus?.();
        }}
        onBlur={() => onLeave(text)}
        onKeyPress={(e) => {
          const key = e.nativeEvent as { key: string; shiftKey?: boolean; isComposing?: boolean };
          if (key.key === 'Escape') onCancel();
          // A phone's return key always starts a new line.
          if (Platform.OS === 'web' && canHover() && key.key === 'Enter' && !key.shiftKey && !key.isComposing) {
            e.preventDefault();
            submit();
          }
        }}
        aria-label={label}
        placeholder={label}
        style={styles.field}
      />
      <View style={styles.actions}>
        <Button keepFocus label={action} tone="solid" onPress={submit} />
        <Button keepFocus label="Cancel" onPress={onCancel} />
        {extra}
      </View>
    </View>
  );
}

/** Starts typing after what is there, with the buttons below in view. */
function toEnd(input: HTMLTextAreaElement) {
  input.setSelectionRange(input.value.length, input.value.length);
  requestAnimationFrame(() => input.parentElement?.scrollIntoView({ block: 'nearest' }));
}

/** "Today, 3:40 PM", "Dec 29, 3:40 PM", or with the year once it's an old one. */
function when(iso: string) {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '';
  const now = new Date();
  const time = date.toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit' });
  if (date.toDateString() === now.toDateString()) return `Today, ${time}`;
  const year = date.getFullYear() === now.getFullYear() ? undefined : 'numeric';
  return `${date.toLocaleDateString(undefined, { month: 'short', day: 'numeric', year })}, ${time}`;
}

const styles = StyleSheet.create({
  heading: { fontFamily: font.title, fontSize: 24, color: color.text, marginBottom: 2 },
  entry: { paddingTop: 4, paddingBottom: 12 },
  meta: { flexDirection: 'row', alignItems: 'center', minHeight: 40, gap: 6, marginBottom: -4 },
  time: { fontFamily: font.medium, fontSize: 16, color: color.muted },
  controls: { flexDirection: 'row' },
  text: { fontFamily: font.body, fontSize: 18, lineHeight: 25, color: color.text },
  composer: { gap: 8, marginTop: 6 },
  field: { minHeight: 74, lineHeight: 25, textAlignVertical: 'top' },
  actions: { flexDirection: 'row', gap: 8, alignItems: 'center' },
  add: { alignSelf: 'flex-start' },
  // Sits with "Add an objective" while there is no log to head.
  addAlone: { marginTop: -24 },
});
