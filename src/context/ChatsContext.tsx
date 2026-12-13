import { collection, onSnapshot, orderBy, query, where } from '@react-native-firebase/firestore';
import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { db } from '../lib/firebase';
import type { Chat } from '../types';
import { useAuth } from './AuthContext';

interface ChatsState {
  chats: Chat[];
  loading: boolean;
}

const ChatsContext = createContext<ChatsState>({ chats: [], loading: true });

/**
 * One live listener for "all chats I'm a member of", shared by every screen.
 * The chat list, the chat header (typing, read receipts) and unread dots all read from it,
 * so we never open the same Firestore listener twice.
 */
export function ChatsProvider({ children }: { children: ReactNode }) {
  const { user } = useAuth();
  const [chats, setChats] = useState<Chat[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!user) {
      setChats([]);
      return;
    }
    const q = query(
      collection(db, 'chats'),
      where('members', 'array-contains', user.uid),
      orderBy('updatedAt', 'desc'),
    );
    return onSnapshot(
      q,
      (snap) => {
        setChats(snap.docs.map((d) => ({ ...(d.data() as Omit<Chat, 'id'>), id: d.id })));
        setLoading(false);
      },
      () => setLoading(false),
    );
  }, [user]);

  const value = useMemo(() => ({ chats, loading }), [chats, loading]);
  return <ChatsContext.Provider value={value}>{children}</ChatsContext.Provider>;
}

export const useChats = () => useContext(ChatsContext);

export function useChat(chatId: string) {
  const { chats } = useChats();
  return chats.find((c) => c.id === chatId);
}

/** Helpers that describe a chat from the current user's point of view. */
export function chatTitle(chat: Chat, myUid: string) {
  if (chat.type === 'group') return chat.name ?? 'Group';
  const otherUid = chat.members.find((m) => m !== myUid) ?? myUid;
  return chat.memberNames[otherUid] ?? 'Chat';
}

export function isUnread(chat: Chat, myUid: string) {
  const last = chat.lastMessage;
  if (!last?.createdAt || last.senderId === myUid) return false;
  const read = chat.lastRead?.[myUid];
  return !read || read.toMillis() < last.createdAt.toMillis();
}
