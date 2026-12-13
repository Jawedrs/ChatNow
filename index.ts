import { getMessaging, setBackgroundMessageHandler } from '@react-native-firebase/messaging';

// Must be registered before the app renders. Notification messages are shown by the
// OS automatically while the app is in the background; this handles data-only ones.
setBackgroundMessageHandler(getMessaging(), async () => {});

import 'expo-router/entry';
