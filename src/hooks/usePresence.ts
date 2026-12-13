import { doc, onSnapshot } from '@react-native-firebase/firestore';
import { useEffect, useState } from 'react';
import { AppState } from 'react-native';
import { db } from '../lib/firebase';
import { setPresence } from '../services/chatService';
import type { UserProfile } from '../types';

/**
 * Marks me online while the app is in the foreground and offline (with lastSeen) when it goes to the background.
 * Note: if the app is killed, Firestore can't detect it; production apps pair this with
 * Realtime Database's onDisconnect() or a heartbeat. See README.
 */
export function useMyPresence(uid: string | undefined) {
  useEffect(() => {
    if (!uid) return;
    setPresence(uid, true).catch(() => {});
    const sub = AppState.addEventListener('change', (state) => {
      setPresence(uid, state === 'active').catch(() => {});
    });
    return () => sub.remove();
  }, [uid]);
}

/** Live profile of another user, for "online" / "last seen" in the chat header. */
export function useUserProfile(uid: string | undefined) {
  const [profile, setProfile] = useState<UserProfile | null>(null);
  useEffect(() => {
    if (!uid) return;
    return onSnapshot(doc(db, 'users', uid), (snap) => {
      setProfile(snap.exists() ? { ...(snap.data() as UserProfile), uid: snap.id } : null);
    });
  }, [uid]);
  return profile;
}
