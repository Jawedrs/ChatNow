import { getAuth } from '@react-native-firebase/auth';
import { getFirestore } from '@react-native-firebase/firestore';
import { getMessaging } from '@react-native-firebase/messaging';
import { getStorage } from '@react-native-firebase/storage';

/**
 * React Native Firebase reads its config from google-services.json (Android) and
 * GoogleService-Info.plist (iOS) at build time, so there is no config object here.
 * These are the shared instances the rest of the app imports.
 */
export const auth = getAuth();
export const db = getFirestore();
export const storage = getStorage();
export const messaging = getMessaging();
