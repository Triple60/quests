import { useEffect, useState } from 'react';
import { Linking, StyleSheet, Text, View } from 'react-native';

import { color, font } from '@/theme';
import { wasDeclined } from '@/trello/auth';
import { useTrello } from '@/trello/TrelloProvider';

import { Button } from './ui';

function ago(date: Date) {
  const minutes = Math.floor((Date.now() - date.getTime()) / 60_000);
  if (minutes < 1) return 'just now';
  if (minutes < 60) return `${minutes} min ago`;
  return `at ${date.toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit' })}`;
}

export function TrelloSettings() {
  const trello = useTrello();
  const { status, lastSynced } = trello;
  const [, tick] = useState(0);
  useEffect(() => {
    const timer = setInterval(() => tick((n) => n + 1), 20_000);
    return () => clearInterval(timer);
  }, []);

  if (!trello.available) {
    return (
      <Text style={styles.body}>Trello isn’t set up in this copy of Quests. Your quests are saved here only.</Text>
    );
  }
  if (!trello.connected) {
    return (
      <View style={styles.stack}>
        <Text role={status === 'signedOut' ? 'alert' : undefined} style={styles.body}>
          {status === 'signedOut'
            ? 'Trello has signed Quests out. Connect again to carry on syncing. Nothing here has been lost.'
            : wasDeclined()
              ? 'Trello wasn’t connected. Try again, and accept on Trello’s page.'
              : 'Keep your quests on a private Trello board, so they’re backed up and shared between your devices. Sample quests you haven’t edited will be removed.'}
        </Text>
        <Button
          label={status === 'signedOut' ? 'Reconnect Trello' : 'Connect Trello'}
          tone="solid"
          onPress={trello.connect}
          style={styles.start}
        />
      </View>
    );
  }

  const synced = lastSynced ? `Synced ${ago(lastSynced)}.` : '';
  const message = {
    off: '',
    syncing: 'Syncing…',
    synced,
    offline: `Can’t reach Trello. Your changes are saved here and will upload when it’s back. ${synced}`,
    signedOut: '',
    lost: 'The quest board can’t be opened. It may have been closed or deleted, or it’s in a different workspace from the one you allowed. Fix that and try again, or start a new board with the quests you have here.',
    boardless:
      'Trello didn’t let Quests create a board. Make one called Quests in the workspace you allowed, then try again.',
    refused: 'Trello turned down some changes. They’re safe here, and Quests will keep trying.',
    failed: `Something went wrong while syncing. Your quests are safe here, and Quests will try again. ${synced}`,
  }[status];

  return (
    <View style={styles.stack}>
      <Text role="status" style={styles.body}>
        {message}
      </Text>
      <View style={styles.actions}>
        {status === 'lost' ? (
          <Button label="Start a new board" onPress={trello.startOver} />
        ) : (
          trello.boardUrl && <Button label="Open the board" onPress={() => Linking.openURL(trello.boardUrl!)} />
        )}
        <Button
          label={status === 'lost' || status === 'boardless' ? 'Try again' : 'Sync now'}
          onPress={trello.syncNow}
        />
        <Button label="Disconnect" tone="danger" onPress={trello.disconnect} />
      </View>
      {trello.legacy && (
        <View style={styles.switch}>
          <Text style={styles.body}>
            {wasDeclined() ? 'The switch didn’t go through, so nothing has changed. ' : ''}
            This connection uses Trello’s older login, which can open all your boards. The newer one is limited to one
            workspace. Your quests and board stay the same.
          </Text>
          <Button label="Switch to the newer login" tone="solid" onPress={trello.connect} style={styles.start} />
        </View>
      )}
      <Text style={styles.quiet}>Disconnecting stops syncing. Your quests stay here and on the board.</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  stack: { gap: 18, maxWidth: 560 },
  body: { fontFamily: font.body, fontSize: 18, lineHeight: 26, color: color.text },
  quiet: { fontFamily: font.body, fontSize: 17, lineHeight: 24, color: color.muted },
  switch: { gap: 14, paddingVertical: 18, borderTopWidth: 1, borderBottomWidth: 1, borderColor: color.line },
  start: { alignSelf: 'flex-start' },
  actions: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
});
