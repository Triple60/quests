import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { useQuests } from '@/quests/store';
import { Comment, Quest } from '@/quests/types';
import { color, font } from '@/theme';

import { Composer } from './Composer';
import { Glyph } from './Icons';
import { canHover, Reveal, Revealed } from './Reveal';
import { Button, IconButton } from './ui';

/** Unposted comments by quest, kept while the app is open so moving around never loses one. */
const drafts = new Map<string, string>();

/** The quest's log. Kept as comments on its Trello card. Takes up no room until there is something in it. */
export function Comments({ quest, beside }: { quest: Quest; beside?: boolean }) {
  const { editing, edit, dispatch } = useQuests();
  const [hasDraft, setHasDraft] = useState(drafts.has(quest.id));

  return (
    <View>
      {quest.comments.length > 0 && (
        <Text role="heading" aria-level={3} style={styles.heading}>
          Log
        </Text>
      )}
      {quest.comments.map((comment) => (
        <Entry key={comment.id} quest={quest} comment={comment} />
      ))}
      {editing?.at === 'newComment' || hasDraft ? (
        <Composer
          label="New log entry"
          action="Add"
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
          label="Add to the log"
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
    <IconButton keepFocus narrow label="Delete entry" onPress={() => removeComment(quest, comment)}>
      <Glyph name="trash" size={18} color={color.muted} />
    </IconButton>
  );

  if (editing?.at === 'comment' && editing.id === comment.id) {
    return (
      <View style={styles.entry}>
        <Composer
          active
          label="Edit entry"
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
            <IconButton narrow label="Edit entry" onPress={() => edit({ at: 'comment', id: comment.id })}>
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
  add: { alignSelf: 'flex-start' },
  // Sits with "Add an objective" while there is no log to head.
  addAlone: { marginTop: -24 },
});
