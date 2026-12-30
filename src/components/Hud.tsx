import { router, usePathname } from 'expo-router';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { useQuests } from '@/quests/store';
import { nextObjective, Quest } from '@/quests/types';
import { color, font } from '@/theme';
import { workspaceId } from '@/trello/auth';
import { useTrello } from '@/trello/TrelloProvider';

import { Glyph, Lantern } from './Icons';
import { Button, IconButton, Panel } from './ui';

/** Undo and save problems. */
export function Notices() {
  const { notice, undo, dismissNotice, saveFailed } = useQuests();
  const { outcome, stuck, connect } = useTrello();
  const reconnect = () => {
    const workspace = workspaceId();
    if (workspace) connect(workspace);
    else router.push('/settings?view=trello');
  };
  const onSettings = usePathname().endsWith('/settings');
  const attention =
    outcome === 'signedOut'
      ? 'Trello has signed Quests out, so changes aren’t syncing.'
      : outcome === 'lost' || outcome === 'boardless'
        ? 'Quests can’t open its Trello board, so changes aren’t syncing.'
        : outcome === 'refused'
          ? 'Trello turned down some changes.'
          : stuck
            ? 'Trello syncing hasn’t been working for a few minutes. Your changes are saved here.'
            : null;

  return (
    <>
      {attention && !onSettings && (
        <Panel style={styles.bar}>
          <Text role="status" style={styles.message}>
            {attention}
          </Text>
          {outcome === 'signedOut' ? (
            <Button label="Reconnect" tone="solid" onPress={reconnect} />
          ) : (
            <Button
              label="Details"
              onPress={() => router.push({ pathname: '/settings', params: { view: 'trello' } })}
            />
          )}
        </Panel>
      )}
      {saveFailed && (
        <Panel style={styles.bar}>
          <Text role="alert" style={[styles.message, { color: color.danger }]}>
            Quests can’t save on this device right now. Changes will be lost when you close the app.
          </Text>
        </Panel>
      )}
      {notice && (
        <Panel style={styles.bar}>
          <Text role="status" style={styles.message}>
            {notice.message}
          </Text>
          <Button label="Undo" onPress={undo} />
          <IconButton label="Dismiss" onPress={dismissNotice}>
            <Glyph name="close" color={color.muted} />
          </IconButton>
        </Panel>
      )}
    </>
  );
}

/** Always on screen: what you are doing now. */
export function Hud({ onOpen }: { onOpen: (quest: Quest) => void }) {
  const { quests, trackedId, dispatch } = useQuests();
  const quest = quests.find((q) => q.id === trackedId);
  const next = quest && nextObjective(quest);

  return (
    <View style={{ gap: 8 }}>
      <Notices />
      <Panel style={styles.bar}>
        <Lantern size={26} color={quest ? color.lantern : color.muted} />
        {quest ? (
          <>
            <Pressable
              role="button"
              aria-label={`Open tracked quest: ${quest.title}`}
              onPress={() => onOpen(quest)}
              style={{ flex: 1 }}>
              <Text numberOfLines={1} style={styles.title}>
                {quest.title}
              </Text>
              <Text numberOfLines={2} style={styles.next}>
                {next ? next.text : quest.objectives.length ? 'Every objective is done' : 'No objectives set'}
              </Text>
            </Pressable>
            {next && (
              <IconButton
                label={`Mark done: ${next.text}`}
                onPress={() => dispatch({ type: 'toggleObjective', id: quest.id, objectiveId: next.id })}>
                <View style={styles.tick}>
                  <Glyph name="check" size={18} color={color.lantern} />
                </View>
              </IconButton>
            )}
          </>
        ) : (
          <Text style={[styles.next, { flex: 1 }]}>No quest tracked</Text>
        )}
      </Panel>
    </View>
  );
}

const styles = StyleSheet.create({
  bar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    paddingVertical: 10,
    paddingLeft: 18,
    paddingRight: 12,
    minHeight: 66,
  },
  title: { fontFamily: font.medium, fontSize: 16, color: color.muted },
  next: { fontFamily: font.medium, fontSize: 19, lineHeight: 23, color: color.text },
  message: { flex: 1, fontFamily: font.medium, fontSize: 18, lineHeight: 23, color: color.text },
  tick: {
    width: 34,
    height: 34,
    borderRadius: 17,
    borderWidth: 2,
    borderColor: color.lantern,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
