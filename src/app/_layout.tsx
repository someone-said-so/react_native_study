import { DarkTheme, DefaultTheme, Stack, ThemeProvider } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { useColorScheme } from 'react-native';

import { AnimatedSplashOverlay } from '@/components/animated-icon';

SplashScreen.preventAutoHideAsync();

const isSignIn = true; // Replace with actual sign-in logic if needed

export default function RootLayout() {
  const colorScheme = useColorScheme();
  return (
    <ThemeProvider value={colorScheme === 'dark' ? DarkTheme : DefaultTheme}>
      <AnimatedSplashOverlay />
      <Stack>
        <Stack.Protected guard={isSignIn}>
          <Stack.Screen name="(tabs)" options={{ headerShown: false, title: 'Home' }} />
          <Stack.Screen name="second" options={{ title: 'Second' }} />
        </Stack.Protected>
        <Stack.Protected guard={!isSignIn}>
          <Stack.Screen name="signin" options={{ title: 'Sign In' }} />
        </Stack.Protected>
      </Stack>
    </ThemeProvider>
  );
}
