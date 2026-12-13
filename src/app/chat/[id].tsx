import * as ImagePicker from 'expo-image-picker';
import { Stack, useLocalSearchParams } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  FlatList,
  KeyboardAvoidingView,
  Platform,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Composer } from '../../components/Composer';
import { MessageBubble, type ReadState } from '../../components/MessageBubble';
import { useAuth } from '../../context/AuthContext';
import { chatTitle, isUnread, useChat } from '../../context/ChatsContext';
import { useMessages } from '../../hooks/useMessages';
import { useUserProfile } from '../../hooks/usePresence';
import { useTyping } from '../../hooks/useTyping';
import { markRead, sendImage, sendText } from '../../services/chatService';
import { colors, formatLastSeen } from '../../theme';
import type { Chat, Message } from '../../types';

/** Read receipt for one of my messages: read once every other member's lastRead is at or after it. */
function readStateFor(message: Message, chat: Chat, myUid: string): ReadState {
  if (message.pending || !message.createdAt) return 'pending';
  const sentAt = message.createdAt.toMillis();
  const others = chat.members.filter((m) => m !== myUid);
  const allRead = others.every((uid) => (chat.lastRead?.[uid]?.toMillis() ?? 0) >= sentAt);
  return allRead ? 'read' : 'sent';
}

export default function ChatScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { user } = useAuth();
  const uid = user!.uid;
  const insets = useSafeAreaInsets();
  const chat = useChat(id);
  const { messages, loading, loadingOlder, loadOlder } = useMessages(id);
  const { onType, stop, typingNames } = useTyping(chat, uid);
  const [uploading, setUploading] = useState(false);

  const otherUid = chat?.type === 'direct' ? chat.members.find((m) => m !== uid) : undefined;
  const other = useUserProfile(otherUid);

  // Mark the chat as read whenever a new message from someone else shows up while it's open.
  const newestId = messages[0]?.id;
  useEffect(() => {
    if (chat && isUnread(chat, uid)) markRead(id, uid).catch(() => {});
  }, [newestId, chat, id, uid]);

  const subtitle = typingNames.length
    ? `${typingNames.join(', ')} typing…`
    : chat?.type === 'group'
      ? `${chat.members.length} members`
      : other?.online
        ? 'online'
        : formatLastSeen(other?.lastSeen?.toDate());

  const send = (text: string) => {
    stop();
    // The write shows up instantly from Firestore's local cache (with a clock icon) and syncs in the background.
    sendText(id, uid, text).catch((e) => Alert.alert('Not sent', e?.message));
  };

  const pickImage = async () => {
    const result = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], quality: 0.7 });
    if (result.canceled) return;
    setUploading(true);
    try {
      await sendImage(id, uid, result.assets[0].uri);
    } catch (e: any) {
      Alert.alert('Upload failed', e?.message ?? 'Try again');
    } finally {
      setUploading(false);
    }
  };

  const renderItem = useCallback(
    ({ item }: { item: Message }) => {
      const mine = item.senderId === uid;
      return (
        <MessageBubble
          message={item}
          mine={mine}
          senderName={chat?.type === 'group' ? chat.memberNames[item.senderId] : undefined}
          readState={mine && chat ? readStateFor(item, chat, uid) : undefined}
        />
      );
    },
    [uid, chat],
  );

  return (
    <KeyboardAvoidingView
      style={styles.screen}
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      keyboardVerticalOffset={Platform.OS === 'ios' ? 90 : 0}
    >
      <Stack.Screen
        options={{
          headerTitle: () => (
            <View>
              <Text style={styles.headerTitle} numberOfLines={1}>
                {chat ? chatTitle(chat, uid) : ''}
              </Text>
              <Text style={[styles.headerSub, typingNames.length > 0 && { color: colors.primary }]}>{subtitle}</Text>
            </View>
          ),
        }}
      />
      {loading ? (
        <ActivityIndicator style={{ flex: 1 }} color={colors.primary} />
      ) : (
        <FlatList
          inverted // newest at the bottom, and the list starts there
          data={messages}
          keyExtractor={(m) => m.id}
          renderItem={renderItem}
          onEndReached={loadOlder} // inverted, so "end" is the top: load older messages
          onEndReachedThreshold={0.3}
          ListFooterComponent={
            loadingOlder ? <ActivityIndicator style={{ margin: 12 }} color={colors.primary} /> : undefined
          }
          contentContainerStyle={{ paddingVertical: 8 }}
          maintainVisibleContentPosition={{ minIndexForVisible: 1 }}
        />
      )}
      <View style={{ paddingBottom: insets.bottom, backgroundColor: colors.card }}>
        <Composer onSend={send} onPickImage={pickImage} onType={onType} uploading={uploading} />
      </View>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background },
  headerTitle: { fontSize: 17, fontWeight: '600', color: colors.text, maxWidth: 240 },
  headerSub: { fontSize: 12, color: colors.muted },
});
