import { router } from 'expo-router';

import { color } from '@/theme';
import { Health, useTrello } from '@/trello/TrelloProvider';

import { Glyph } from './Icons';
import { IconButton } from './ui';

const looks = {
  off: { icon: 'cloudOff', tint: color.text, label: 'Not connected to Trello. Quests are saved on this device only.' },
  good: { icon: 'cloudGood', tint: color.text, label: 'Syncing with Trello' },
  waiting: { icon: 'cloudWaiting', tint: color.lantern, label: 'Can’t reach Trello. Changes will upload later.' },
  trouble: { icon: 'cloudTrouble', tint: color.lantern, label: 'Trello isn’t syncing' },
} as const satisfies Record<Exclude<Health, 'none'>, object>;

/** Shows at a glance whether quests are reaching Trello, and leads to the details. */
export function TrelloStatus() {
  const { health } = useTrello();
  if (health === 'none') return null;
  const { icon, tint, label } = looks[health];
  return (
    <IconButton label={label} onPress={() => router.push({ pathname: '/settings', params: { view: 'trello' } })}>
      <Glyph name={icon} size={26} color={tint} />
    </IconButton>
  );
}
