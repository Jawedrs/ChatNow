import { initializeApp } from 'firebase-admin/app';
import { FieldValue, getFirestore } from 'firebase-admin/firestore';
import { getMessaging } from 'firebase-admin/messaging';
import { onDocumentCreated } from 'firebase-functions/v2/firestore';

initializeApp();

/**
 * When a message is written, push a notification to every other member of the chat
 * through Firebase Cloud Messaging, and drop tokens FCM says are no longer valid.
 */
export const onNewMessage = onDocumentCreated('chats/{chatId}/messages/{messageId}', async (event) => {
  const message = event.data?.data();
  if (!message) return;
  const db = getFirestore();
  const chatId = event.params.chatId;

  const chat = (await db.doc(`chats/${chatId}`).get()).data();
  if (!chat) return;

  const senderName: string = chat.memberNames?.[message.senderId] ?? 'Someone';
  const title = chat.type === 'group' ? `${senderName} in ${chat.name}` : senderName;
  const body: string = message.imageUrl ? '📷 Photo' : String(message.text ?? '').slice(0, 120);

  const recipients: string[] = chat.members.filter((uid: string) => uid !== message.senderId);
  const profiles = await Promise.all(recipients.map((uid) => db.doc(`users/${uid}`).get()));

  await Promise.all(
    profiles.map(async (snap) => {
      const tokens: string[] = snap.get('fcmTokens') ?? [];
      if (!tokens.length) return;
      const res = await getMessaging().sendEachForMulticast({
        tokens,
        notification: { title, body },
        data: { chatId },
        android: { priority: 'high', notification: { channelId: 'messages' } },
      });
      const dead = res.responses.map((r, i) => (r.success ? null : tokens[i])).filter((t): t is string => t !== null);
      if (dead.length) await snap.ref.update({ fcmTokens: FieldValue.arrayRemove(...dead) });
    }),
  );
});
