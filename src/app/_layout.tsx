import {
  AlegreyaSans_400Regular,
  AlegreyaSans_500Medium,
  AlegreyaSans_700Bold,
} from '@expo-google-fonts/alegreya-sans';
import { Grenze_600SemiBold } from '@expo-google-fonts/grenze';
import { useFonts } from 'expo-font';
import { DarkTheme, Stack, ThemeProvider } from 'expo-router';
import { StatusBar } from 'expo-status-bar';

import { Landscape } from '@/components/Landscape';
import { QuestProvider, useQuests } from '@/quests/store';
import { color } from '@/theme';
import { TrelloProvider } from '@/trello/TrelloProvider';

const theme = { ...DarkTheme, colors: { ...DarkTheme.colors, background: color.ground } };

export default function RootLayout() {
  const [loaded, error] = useFonts({
    Grenze_600SemiBold,
    AlegreyaSans_400Regular,
    AlegreyaSans_500Medium,
    AlegreyaSans_700Bold,
  });
  return (
    <QuestProvider>
      <TrelloProvider>
        <ThemeProvider value={theme}>
          <StatusBar style="light" />
          <Screens fontsReady={loaded || !!error} />
        </ThemeProvider>
      </TrelloProvider>
    </QuestProvider>
  );
}

function Screens({ fontsReady }: { fontsReady: boolean }) {
  const { ready } = useQuests();
  // Quests live on the device, so there is nothing to show until they load.
  if (!ready || !fontsReady) return <Landscape />;
  return (
    <Stack screenOptions={{ headerShown: false }}>
      <Stack.Screen name="index" options={{ title: 'Quests' }} />
      <Stack.Screen name="quest" options={{ title: 'Quest' }} />
      <Stack.Screen name="settings" options={{ title: 'Settings' }} />
    </Stack>
  );
}
