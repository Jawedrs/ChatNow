import { Ionicons } from '@expo/vector-icons';
import { Link, Stack, router } from 'expo-router';
import { ActivityIndicator, FlatList, Pressable, StyleSheet, Text, View } from 'react-native';
import { Avatar } from '../components/Avatar';
import { useAuth } from '../context/AuthContext';
import { chatTitle, isUnread, useChats } from '../context/ChatsContext';
import { colors, formatTime } from '../theme';
import type { Chat } from '../types';

export default function ChatList() {
  const { user } = useAuth();
  const { chats, loading } = useChats();
  const uid = user!.uid;

  const renderItem = ({ item }: { item: Chat }) => {
    const title = chatTitle(item, uid);
    const unread = isUnread(item, uid);
    const typing = Object.entries(item.typing ?? {}).some(([id, on]) => on && id !== uid);
    const preview = item.lastMessage
      ? `${item.lastMessage.senderId === uid ? 'You: ' : ''}${item.lastMessage.text}`
      : 'Say hello 👋';
    return (
      <Pressable style={styles.row} onPress={() => router.push({ pathname: '/chat/[id]', params: { id: item.id } })}>
        <Avatar name={title} />
        <View style={styles.middle}>
          <Text style={[styles.title, unread && styles.bold]} numberOfLines={1}>
            {item.type === 'group' ? '👥 ' : ''}
            {title}
          </Text>
          <Text style={[styles.preview, typing && styles.typing, unread && styles.bold]} numberOfLines={1}>
            {typing ? 'typing…' : preview}
          </Text>
        </View>
        <View style={styles.right}>
          <Text style={styles.time}>{formatTime(item.lastMessage?.createdAt?.toDate())}</Text>
          {unread ? <View style={styles.unreadDot} /> : null}
        </View>
      </Pressable>
    );
  };

  return (
    <View style={styles.screen}>
      <Stack.Screen
        options={{
          headerRight: () => (
            <Link href="/profile" asChild>
              <Pressable hitSlop={8} accessibilityLabel="Profile">
                <Ionicons name="person-circle-outline" size={28} color={colors.primaryDark} />
              </Pressable>
            </Link>
          ),
        }}
      />
      {loading ? (
        <ActivityIndicator style={{ marginTop: 48 }} color={colors.primary} />
      ) : (
        <FlatList
          data={chats}
          keyExtractor={(c) => c.id}
          renderItem={renderItem}
          ItemSeparatorComponent={() => <View style={styles.sep} />}
          ListEmptyComponent={
            <View style={styles.empty}>
              <Ionicons name="chatbubbles-outline" size={56} color={colors.border} />
              <Text style={styles.emptyText}>No chats yet. Tap + to start one.</Text>
            </View>
          }
        />
      )}
      <Link href="/new-chat" asChild>
        <Pressable style={styles.fab} accessibilityLabel="New chat">
          <Ionicons name="add" size={28} color="#fff" />
        </Pressable>
      </Link>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.card },
  row: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 16, paddingVertical: 12, gap: 12 },
  middle: { flex: 1, gap: 2 },
  title: { fontSize: 16, color: colors.text, fontWeight: '500' },
  preview: { fontSize: 14, color: colors.muted },
  typing: { color: colors.primary, fontStyle: 'italic' },
  bold: { fontWeight: '700', color: colors.text },
  right: { alignItems: 'flex-end', gap: 6 },
  time: { fontSize: 12, color: colors.muted },
  unreadDot: { width: 10, height: 10, borderRadius: 5, backgroundColor: colors.primary },
  sep: { height: 1, backgroundColor: colors.border, marginLeft: 72 },
  empty: { alignItems: 'center', marginTop: 96, gap: 12 },
  emptyText: { color: colors.muted, fontSize: 15 },
  fab: {
    position: 'absolute',
    right: 20,
    bottom: 32,
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    elevation: 4,
    shadowColor: '#000',
    shadowOpacity: 0.2,
    shadowRadius: 6,
    shadowOffset: { width: 0, height: 3 },
  },
});
