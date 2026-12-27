import { Fraunces_600SemiBold } from '@expo-google-fonts/fraunces';
import {
  Manrope_400Regular,
  Manrope_500Medium,
  Manrope_600SemiBold,
  Manrope_700Bold,
  Manrope_800ExtraBold,
} from '@expo-google-fonts/manrope';
import { useFonts } from 'expo-font';
import * as Notifications from 'expo-notifications';
import { DarkTheme, DefaultTheme, router, Stack, ThemeProvider } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useEffect } from 'react';
import { Platform, useColorScheme } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';

import { Colors, type Theme } from '@/constants/theme';
import { AuthProvider, useAuth } from '@/context/auth-context';
import { DocumentsProvider } from '@/context/documents-context';

void SplashScreen.preventAutoHideAsync();

function navigationTheme(theme: Theme, dark: boolean) {
  const base = dark ? DarkTheme : DefaultTheme;

  return {
    ...base,
    colors: {
      ...base.colors,
      background: theme.background,
      card: theme.background,
      text: theme.text,
      border: theme.border,
      primary: theme.hero,
    },
  };
}

/**
 * Opens the record a reminder belongs to when its notification is tapped —
 * both from a cold start and while the app is running (the pattern from the
 * expo-notifications docs). Reminders only navigate inside a signed-in
 * session; the response is always cleared so it cannot re-trigger.
 */
function ReminderTapHandler() {
  const { user } = useAuth();

  useEffect(() => {
    if (Platform.OS === 'web') return;

    const openReminder = (notification: Notifications.Notification) => {
      Notifications.clearLastNotificationResponse();
      if (!user) return;

      const data = notification.request.content.data as { documentId?: unknown } | undefined;
      if (typeof data?.documentId === 'string') {
        router.push({ pathname: '/document/[id]', params: { id: data.documentId } });
      } else {
        router.push('/(app)/alerts');
      }
    };

    const last = Notifications.getLastNotificationResponse();
    if (last?.notification) openReminder(last.notification);

    const subscription = Notifications.addNotificationResponseReceivedListener((response) =>
      openReminder(response.notification),
    );
    return () => subscription.remove();
  }, [user]);

  return null;
}

export default function RootLayout() {
  const scheme = useColorScheme();
  const dark = scheme === 'dark';
  const theme = Colors[dark ? 'dark' : 'light'];

  const [fontsLoaded, fontError] = useFonts({
    Fraunces_600SemiBold,
    Manrope_400Regular,
    Manrope_500Medium,
    Manrope_600SemiBold,
    Manrope_700Bold,
    Manrope_800ExtraBold,
  });

  useEffect(() => {
    if (fontsLoaded || fontError) {
      void SplashScreen.hideAsync();
    }
  }, [fontsLoaded, fontError]);

  if (!fontsLoaded && !fontError) return null;

  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <ThemeProvider value={navigationTheme(theme, dark)}>
        <AuthProvider>
          <ReminderTapHandler />
          <DocumentsProvider>
            <StatusBar style={dark ? 'light' : 'dark'} />
            <Stack
              screenOptions={{
                headerShown: false,
                contentStyle: { backgroundColor: theme.background },
                animation: 'slide_from_right',
              }}>
              <Stack.Screen name="(auth)" />
              <Stack.Screen name="(app)" />
              <Stack.Screen
                name="add-document"
                options={{ presentation: 'modal', animation: 'slide_from_bottom' }}
              />
              <Stack.Screen name="document/[id]" />
              <Stack.Screen
                name="reminder-confirmation"
                options={{ presentation: 'modal', animation: 'slide_from_bottom' }}
              />
            </Stack>
          </DocumentsProvider>
        </AuthProvider>
      </ThemeProvider>
    </GestureHandlerRootView>
  );
}
