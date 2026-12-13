import { useCallback, useEffect, useRef } from 'react';
import { setTyping } from '../services/chatService';
import type { Chat } from '../types';

const IDLE_MS = 2500;

/**
 * Typing indicator.
 * - onType() sets typing=true once (not on every keystroke) and turns it off after 2.5 s of no typing.
 * - typingNames lists the other members who are typing, read from the live chat document.
 */
export function useTyping(chat: Chat | undefined, myUid: string) {
  const isTyping = useRef(false);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const chatId = chat?.id;

  const stop = useCallback(() => {
    clearTimeout(timer.current);
    if (isTyping.current && chatId) {
      isTyping.current = false;
      setTyping(chatId, myUid, false).catch(() => {});
    }
  }, [chatId, myUid]);

  const onType = useCallback(() => {
    if (!chatId) return;
    if (!isTyping.current) {
      isTyping.current = true;
      setTyping(chatId, myUid, true).catch(() => {});
    }
    clearTimeout(timer.current);
    timer.current = setTimeout(stop, IDLE_MS);
  }, [chatId, myUid, stop]);

  useEffect(() => stop, [stop]); // stop typing when leaving the chat

  const typingNames = chat
    ? Object.entries(chat.typing ?? {})
        .filter(([uid, on]) => on && uid !== myUid)
        .map(([uid]) => chat.memberNames[uid] ?? 'Someone')
    : [];

  return { onType, stop, typingNames };
}
