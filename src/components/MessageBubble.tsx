import { Ionicons } from '@expo/vector-icons';
import { Image } from 'expo-image';
import { memo } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { colors, formatTime } from '../theme';
import type { Message } from '../types';

export type ReadState = 'pending' | 'sent' | 'read';

interface Props {
  message: Message;
  mine: boolean;
  senderName?: string; // shown in group chats
  readState?: ReadState; // only for my messages
}

/** One chat bubble. memo() keeps old bubbles from re-rendering when a new message arrives. */
export const MessageBubble = memo(function MessageBubble({ message, mine, senderName, readState }: Props) {
  return (
    <View style={[styles.row, mine ? styles.rowMine : styles.rowTheirs]}>
      <View style={[styles.bubble, mine ? styles.mine : styles.theirs, message.imageUrl ? styles.imageBubble : null]}>
        {senderName && !mine ? <Text style={styles.sender}>{senderName}</Text> : null}
        {message.imageUrl ? (
          <Image source={message.imageUrl} style={styles.image} contentFit="cover" cachePolicy="memory-disk" />
        ) : null}
        {message.text ? <Text style={[styles.text, mine && { color: '#fff' }]}>{message.text}</Text> : null}
        <View style={styles.meta}>
          <Text style={[styles.time, mine && { color: '#E0F2FE' }]}>{formatTime(message.createdAt?.toDate())}</Text>
          {mine && readState ? (
            <Ionicons
              name={readState === 'pending' ? 'time-outline' : readState === 'read' ? 'checkmark-done' : 'checkmark'}
              size={14}
              color={readState === 'read' ? '#FDE68A' : '#E0F2FE'}
              accessibilityLabel={readState}
            />
          ) : null}
        </View>
      </View>
    </View>
  );
});

const styles = StyleSheet.create({
  row: { paddingHorizontal: 12, marginVertical: 2, flexDirection: 'row' },
  rowMine: { justifyContent: 'flex-end' },
  rowTheirs: { justifyContent: 'flex-start' },
  bubble: { maxWidth: '78%', borderRadius: 16, paddingHorizontal: 12, paddingVertical: 8 },
  mine: { backgroundColor: colors.bubbleMine, borderBottomRightRadius: 4 },
  theirs: { backgroundColor: colors.bubbleTheirs, borderBottomLeftRadius: 4 },
  imageBubble: { padding: 4 },
  sender: { fontSize: 12, fontWeight: '700', color: colors.primaryDark, marginBottom: 2 },
  image: { width: 220, height: 220, borderRadius: 12, backgroundColor: colors.border },
  text: { fontSize: 16, color: colors.text, lineHeight: 21 },
  meta: { flexDirection: 'row', alignItems: 'center', justifyContent: 'flex-end', gap: 4, marginTop: 2 },
  time: { fontSize: 11, color: colors.muted },
});
