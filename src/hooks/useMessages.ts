import {
  collection,
  endAt,
  getDocs,
  limit,
  onSnapshot,
  orderBy,
  query,
  startAfter,
  type QueryDocumentSnapshot,
} from '@react-native-firebase/firestore';
import { useCallback, useEffect, useRef, useState } from 'react';
import { db } from '../lib/firebase';
import type { Message } from '../types';

export const PAGE_SIZE = 25;

type Snap = QueryDocumentSnapshot;

const toMessage = (d: Snap): Message => {
  const data = d.data({ serverTimestamps: 'estimate' });
  return {
    id: d.id,
    senderId: data.senderId,
    text: data.text,
    imageUrl: data.imageUrl,
    createdAt: data.createdAt ?? null,
    pending: d.metadata.hasPendingWrites,
  };
};

/**
 * Paginated, real-time messages for one chat (newest first, for an inverted FlatList).
 *
 * 1. Fetch the newest PAGE_SIZE messages once. The oldest of those is the "anchor".
 * 2. Live-listen to every message from the anchor up to now. New messages arrive here,
 *    and the window only grows, so nothing falls out of view.
 * 3. loadOlder() fetches the next PAGE_SIZE messages before the oldest we have, once (no listener).
 *
 * Only the newest page is live, so long conversations stay fast to open and cheap to read.
 */
export function useMessages(chatId: string) {
  const [live, setLive] = useState<Message[]>([]);
  const [older, setOlder] = useState<Message[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadingOlder, setLoadingOlder] = useState(false);
  const [hasMore, setHasMore] = useState(false);
  const oldestDoc = useRef<Snap | null>(null);

  useEffect(() => {
    let unsubscribe: (() => void) | undefined;
    let cancelled = false;
    const messages = collection(db, 'chats', chatId, 'messages');

    (async () => {
      const first = await getDocs(query(messages, orderBy('createdAt', 'desc'), limit(PAGE_SIZE)));
      if (cancelled) return;
      const anchor = first.docs[first.docs.length - 1];
      oldestDoc.current = anchor ?? null;
      setHasMore(first.size === PAGE_SIZE);

      const liveQuery = anchor
        ? query(messages, orderBy('createdAt', 'desc'), endAt(anchor))
        : query(messages, orderBy('createdAt', 'desc'));
      unsubscribe = onSnapshot(liveQuery, { includeMetadataChanges: true }, (snap) => {
        setLive(snap.docs.map(toMessage));
        setLoading(false);
      });
    })().catch(() => setLoading(false));

    return () => {
      cancelled = true;
      unsubscribe?.();
      setLive([]);
      setOlder([]);
      setLoading(true);
    };
  }, [chatId]);

  const loadOlder = useCallback(async () => {
    if (!hasMore || loadingOlder || !oldestDoc.current) return;
    setLoadingOlder(true);
    try {
      const snap = await getDocs(
        query(
          collection(db, 'chats', chatId, 'messages'),
          orderBy('createdAt', 'desc'),
          startAfter(oldestDoc.current),
          limit(PAGE_SIZE),
        ),
      );
      if (snap.docs.length) oldestDoc.current = snap.docs[snap.docs.length - 1];
      setOlder((prev) => [...prev, ...snap.docs.map(toMessage)]);
      setHasMore(snap.size === PAGE_SIZE);
    } finally {
      setLoadingOlder(false);
    }
  }, [chatId, hasMore, loadingOlder]);

  return { messages: [...live, ...older], loading, loadingOlder, hasMore, loadOlder };
}
