import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { ActivityIndicator, View } from 'react-native';
import { AuthProvider, useAuth } from '../context/AuthContext';
import { ChatsProvider } from '../context/ChatsContext';
import { useMyPresence } from '../hooks/usePresence';
import { usePushNotifications } from '../hooks/usePushNotifications';
import { colors } from '../theme';

function RootStack() {
  const { user, initializing } = useAuth();
  useMyPresence(user?.uid);
  usePushNotifications(user?.uid);

  if (initializing) {
    return (
      <View style={{ flex: 1, justifyContent: 'center' }}>
        <ActivityIndicator color={colors.primary} />
      </View>
    );
  }

  // Stack.Protected: signed-out users can only reach the auth screens, and vice versa.
  // When `user` changes, Expo Router redirects automatically.
  return (
    <Stack screenOptions={{ headerTintColor: colors.primaryDark, headerBackButtonDisplayMode: 'minimal' }}>
      <Stack.Protected guard={!!user}>
        <Stack.Screen name="index" options={{ title: 'ChatNow' }} />
        <Stack.Screen name="chat/[id]" options={{ title: '' }} />
        <Stack.Screen name="new-chat" options={{ title: 'New chat', presentation: 'modal' }} />
        <Stack.Screen name="profile" options={{ title: 'Profile' }} />
      </Stack.Protected>
      <Stack.Protected guard={!user}>
        <Stack.Screen name="sign-in" options={{ headerShown: false }} />
        <Stack.Screen name="sign-up" options={{ title: 'Create account' }} />
        <Stack.Screen name="phone" options={{ title: 'Sign in with phone' }} />
      </Stack.Protected>
    </Stack>
  );
}

export default function RootLayout() {
  return (
    <AuthProvider>
      <ChatsProvider>
        <StatusBar style="dark" />
        <RootStack />
      </ChatsProvider>
    </AuthProvider>
  );
}
