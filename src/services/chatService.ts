import {
  addDoc,
  arrayUnion,
  collection,
  doc,
  getDoc,
  getDocs,
  limit,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
} from '@react-native-firebase/firestore';
import { getDownloadURL, putFile, ref } from '@react-native-firebase/storage';
import { db, storage } from '../lib/firebase';
import type { UserProfile } from '../types';

/**
 * All Firestore and Storage writes live here, so screens and hooks stay about UI.
 *
 * Data model
 *   users/{uid}                      profile, presence, FCM tokens
 *   chats/{chatId}                   members, last message, typing map, read receipts map
 *   chats/{chatId}/messages/{id}     the messages themselves
 */

/** A direct chat's id is the two uids sorted, so both people always open the same chat. */
export const directChatId = (a: string, b: string) => [a, b].sort().join('_');

export async function openDirectChat(me: UserProfile, other: UserProfile): Promise<string> {
  const id = directChatId(me.uid, other.uid);
  const chatRef = doc(db, 'chats', id);
  if (!(await getDoc(chatRef)).exists()) {
    await setDoc(chatRef, {
      type: 'direct',
      members: [me.uid, other.uid],
      memberNames: { [me.uid]: me.displayName, [other.uid]: other.displayName },
      lastMessage: null,
      updatedAt: serverTimestamp(),
      typing: {},
      lastRead: {},
    });
  }
  return id;
}

export async function createGroup(me: UserProfile, others: UserProfile[], name: string): Promise<string> {
  const all = [me, ...others];
  const created = await addDoc(collection(db, 'chats'), {
    type: 'group',
    name: name.trim(),
    members: all.map((u) => u.uid),
    memberNames: Object.fromEntries(all.map((u) => [u.uid, u.displayName])),
    lastMessage: null,
    updatedAt: serverTimestamp(),
    typing: {},
    lastRead: {},
  });
  return created.id;
}

/**
 * Writes the message and updates the chat's preview in one atomic batch,
 * so the chat list and the conversation never disagree.
 */
async function writeMessage(chatId: string, senderId: string, content: { text?: string; imageUrl?: string }) {
  const batch = writeBatch(db);
  const messageRef = doc(collection(db, 'chats', chatId, 'messages'));
  batch.set(messageRef, { senderId, ...content, createdAt: serverTimestamp() });
  batch.update(doc(db, 'chats', chatId), {
    lastMessage: { text: content.text ?? '📷 Photo', senderId, createdAt: serverTimestamp() },
    updatedAt: serverTimestamp(),
    [`typing.${senderId}`]: false,
    [`lastRead.${senderId}`]: serverTimestamp(),
  });
  await batch.commit();
}

export function sendText(chatId: string, senderId: string, text: string) {
  return writeMessage(chatId, senderId, { text: text.trim() });
}

/** Uploads a local image file to Firebase Storage, then sends its download URL as a message. */
export async function sendImage(chatId: string, senderId: string, localUri: string) {
  const fileRef = ref(storage, `chats/${chatId}/${Date.now()}_${senderId}.jpg`);
  await putFile(fileRef, localUri, { contentType: 'image/jpeg' });
  const imageUrl = await getDownloadURL(fileRef);
  await writeMessage(chatId, senderId, { imageUrl });
}

/** Read receipt: "I have seen everything up to now". */
export function markRead(chatId: string, uid: string) {
  return updateDoc(doc(db, 'chats', chatId), { [`lastRead.${uid}`]: serverTimestamp() });
}

export function setTyping(chatId: string, uid: string, typing: boolean) {
  return updateDoc(doc(db, 'chats', chatId), { [`typing.${uid}`]: typing });
}

/** Prefix search on the lower-cased display name. */
export async function searchUsers(text: string, myUid: string): Promise<UserProfile[]> {
  const q = text.trim().toLowerCase();
  const base = collection(db, 'users');
  const snap = await getDocs(
    q
      ? query(base, where('nameLower', '>=', q), where('nameLower', '<=', q + ''), limit(20))
      : query(base, orderBy('nameLower'), limit(20)),
  );
  return snap.docs.map((d) => ({ ...(d.data() as UserProfile), uid: d.id })).filter((u) => u.uid !== myUid);
}

export function saveFcmToken(uid: string, token: string) {
  return updateDoc(doc(db, 'users', uid), { fcmTokens: arrayUnion(token) });
}

export function setPresence(uid: string, online: boolean) {
  return updateDoc(doc(db, 'users', uid), { online, lastSeen: serverTimestamp() });
}
