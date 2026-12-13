import type { Timestamp } from '@react-native-firebase/firestore';

export type { Timestamp };

/** users/{uid} */
export interface UserProfile {
  uid: string;
  displayName: string;
  nameLower: string; // for prefix search
  contact: string; // email or phone, shown in search results
  online: boolean;
  lastSeen: Timestamp | null;
  fcmTokens?: string[];
}

/** chats/{chatId} */
export interface Chat {
  id: string;
  type: 'direct' | 'group';
  name?: string; // groups only
  members: string[];
  memberNames: Record<string, string>;
  lastMessage: { text: string; senderId: string; createdAt: Timestamp | null } | null;
  updatedAt: Timestamp | null;
  typing: Record<string, boolean>;
  lastRead: Record<string, Timestamp>;
}

/** chats/{chatId}/messages/{messageId} */
export interface Message {
  id: string;
  senderId: string;
  text?: string;
  imageUrl?: string;
  createdAt: Timestamp | null; // null until the server sets it
  pending: boolean; // true while the write hasn't reached the server
}
