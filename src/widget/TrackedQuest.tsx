import { HStack, Image, Spacer, Text, VStack } from '@expo/ui/swift-ui';
import {
  containerBackground,
  font,
  foregroundStyle,
  frame,
  lineLimit,
  minimumScaleFactor,
  widgetURL,
} from '@expo/ui/swift-ui/modifiers';
import { createWidget, WidgetEnvironment } from 'expo-widgets';

import type { Tracked } from './tracked';

/**
 * The tracked quest and its next objective, on the Home Screen and Lock Screen.
 * This function runs inside the widget, on its own: it can't use anything defined outside it, except what is imported
 * from Expo.
 */
const TrackedQuest = (quest: Tracked, environment: WidgetEnvironment) => {
  'widget';
  const text = '#F1F5EC';
  const muted = '#B4CBC4';
  const lantern = '#F6C667';
  const family = environment.widgetFamily;
  const link = widgetURL(quest.id ? `quests://quest?id=${quest.id}` : 'quests://');

  if (family === 'accessoryInline') {
    return <Text modifiers={[link, containerBackground('#00000000', 'widget')]}>{quest.next}</Text>;
  }
  if (family === 'accessoryRectangular') {
    return (
      <VStack
        alignment="leading"
        spacing={1}
        modifiers={[
          frame({ maxWidth: Infinity, maxHeight: Infinity, alignment: 'leading' }),
          link,
          containerBackground('#00000000', 'widget'),
        ]}>
        {quest.title ? (
          <Text modifiers={[font({ size: 13, weight: 'semibold' }), lineLimit(1)]}>{quest.title}</Text>
        ) : null}
        <Text modifiers={[font({ size: 15 }), lineLimit(2)]}>{quest.next}</Text>
      </VStack>
    );
  }
  const small = family === 'systemSmall';
  return (
    <VStack
      alignment="leading"
      spacing={small ? 6 : 8}
      modifiers={[
        frame({ maxWidth: Infinity, maxHeight: Infinity, alignment: 'topLeading' }),
        link,
        containerBackground(
          {
            type: 'linearGradient',
            colors: ['#1D5560', '#0D282E'],
            startPoint: { x: 0.5, y: 0 },
            endPoint: { x: 0.5, y: 1 },
          },
          'widget',
        ),
      ]}>
      <HStack spacing={6}>
        <Image systemName="flame.fill" size={small ? 14 : 16} color={lantern} />
        <Text modifiers={[font({ size: small ? 13 : 15, weight: 'medium' }), foregroundStyle(muted), lineLimit(1)]}>
          {quest.title || 'Quests'}
        </Text>
      </HStack>
      <Text
        modifiers={[
          font({ size: small ? 18 : 22, weight: 'semibold', design: 'serif' }),
          foregroundStyle(text),
          lineLimit(small ? 4 : 3),
          minimumScaleFactor(0.8),
        ]}>
        {quest.next}
      </Text>
      <Spacer />
      {quest.progress ? <Text modifiers={[font({ size: 13 }), foregroundStyle(muted)]}>{quest.progress}</Text> : null}
    </VStack>
  );
};

export default createWidget<Tracked>('TrackedQuest', TrackedQuest, {
  id: '',
  title: '',
  next: 'Open Quests to choose a quest to track',
  progress: '',
});
