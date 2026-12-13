import { onAuthStateChanged, signOut as fbSignOut, type User as AuthUser } from '@react-native-firebase/auth';
import { doc, getDoc, onSnapshot, serverTimestamp, setDoc, updateDoc } from '@react-native-firebase/firestore';
import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { auth, db } from '../lib/firebase';
import type { UserProfile } from '../types';

interface AuthState {
  user: AuthUser | null;
  profile: UserProfile | null;
  initializing: boolean;
  signOut: () => Promise<void>;
  updateName: (name: string) => Promise<void>;
}

const AuthContext = createContext<AuthState | null>(null);

/** Makes sure every signed-in user has a users/{uid} profile document. */
async function ensureProfile(user: AuthUser) {
  const ref = doc(db, 'users', user.uid);
  if ((await getDoc(ref)).exists()) return;
  const displayName = user.displayName || user.phoneNumber || user.email?.split('@')[0] || 'New user';
  await setDoc(ref, {
    displayName,
    nameLower: displayName.toLowerCase(),
    contact: user.email ?? user.phoneNumber ?? '',
    online: true,
    lastSeen: serverTimestamp(),
    fcmTokens: [],
  });
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [initializing, setInitializing] = useState(true);

  // 1. Follow Firebase Auth. Firebase keeps the session on the device, so this fires on launch too.
  useEffect(
    () =>
      onAuthStateChanged(auth, async (u) => {
        if (u) await ensureProfile(u);
        setUser(u);
        if (!u) setProfile(null);
        setInitializing(false);
      }),
    [],
  );

  // 2. Live-listen to the signed-in user's profile document.
  useEffect(() => {
    if (!user) return;
    return onSnapshot(doc(db, 'users', user.uid), (snap) => {
      if (snap.exists()) setProfile({ ...(snap.data() as UserProfile), uid: snap.id });
    });
  }, [user]);

  const value = useMemo<AuthState>(
    () => ({
      user,
      profile,
      initializing,
      signOut: async () => {
        if (user) await updateDoc(doc(db, 'users', user.uid), { online: false, lastSeen: serverTimestamp() });
        await fbSignOut(auth);
      },
      updateName: async (name: string) => {
        if (!user) return;
        await updateDoc(doc(db, 'users', user.uid), { displayName: name, nameLower: name.toLowerCase() });
      },
    }),
    [user, profile, initializing],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

/** Custom hook so screens never touch the context object directly. */
export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside <AuthProvider>');
  return ctx;
}
