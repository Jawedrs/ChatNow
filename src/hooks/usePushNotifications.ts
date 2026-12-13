import {
  getInitialNotification,
  getToken,
  onNotificationOpenedApp,
  onTokenRefresh,
} from '@react-native-firebase/messaging';
import * as Notifications from 'expo-notifications';
import { router } from 'expo-router';
import { useEffect } from 'react';
import { Platform } from 'react-native';
import { messaging } from '../lib/firebase';
import { saveFcmToken } from '../services/chatService';

/**
 * Push notifications with Firebase Cloud Messaging.
 * 1. Ask permission (expo-notifications handles the Android 13+ runtime prompt) and create the Android channel.
 * 2. Save this device's FCM token on the user's profile; the Cloud Function sends to these tokens.
 * 3. Tapping a notification opens that chat, whether the app was in the background or closed.
 */
export function usePushNotifications(uid: string | undefined) {
  useEffect(() => {
    if (!uid) return;
    let unsubRefresh: (() => void) | undefined;

    (async () => {
      if (Platform.OS === 'android') {
        await Notifications.setNotificationChannelAsync('messages', {
          name: 'Messages',
          importance: Notifications.AndroidImportance.HIGH,
        });
      }
      const { status } = await Notifications.requestPermissionsAsync();
      if (status !== 'granted') return;
      await saveFcmToken(uid, await getToken(messaging));
      unsubRefresh = onTokenRefresh(messaging, (token) => saveFcmToken(uid, token));
    })().catch((e) => console.warn('push setup failed', e));

    const openChat = (chatId?: unknown) => {
      if (typeof chatId === 'string') router.push({ pathname: '/chat/[id]', params: { id: chatId } });
    };
    const unsubOpened = onNotificationOpenedApp(messaging, (m) => openChat(m.data?.chatId));
    getInitialNotification(messaging).then((m) => openChat(m?.data?.chatId));

    return () => {
      unsubRefresh?.();
      unsubOpened();
    };
  }, [uid]);
}
