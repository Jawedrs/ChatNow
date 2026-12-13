import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import { Alert, FlatList, Pressable, StyleSheet, Switch, Text, View } from 'react-native';
import { Avatar } from '../components/Avatar';
import { Button, Input } from '../components/ui';
import { useAuth } from '../context/AuthContext';
import { createGroup, openDirectChat, searchUsers } from '../services/chatService';
import { colors } from '../theme';
import type { UserProfile } from '../types';

/** Search people by name. Tap one to open a 1:1 chat, or switch on "Group" to pick several. */
export default function NewChat() {
  const { profile } = useAuth();
  const [search, setSearch] = useState('');
  const [results, setResults] = useState<UserProfile[]>([]);
  const [groupMode, setGroupMode] = useState(false);
  const [selected, setSelected] = useState<UserProfile[]>([]);
  const [groupName, setGroupName] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!profile) return;
    const id = setTimeout(() => {
      searchUsers(search, profile.uid)
        .then(setResults)
        .catch(() => setResults([]));
    }, 300); // debounce
    return () => clearTimeout(id);
  }, [search, profile]);

  const open = async (other: UserProfile) => {
    if (!profile) return;
    if (groupMode) {
      setSelected((s) => (s.some((u) => u.uid === other.uid) ? s.filter((u) => u.uid !== other.uid) : [...s, other]));
      return;
    }
    const id = await openDirectChat(profile, other);
    router.replace({ pathname: '/chat/[id]', params: { id } });
  };

  const makeGroup = async () => {
    if (!profile) return;
    if (!groupName.trim()) return Alert.alert('Give the group a name');
    setBusy(true);
    try {
      const id = await createGroup(profile, selected, groupName);
      router.replace({ pathname: '/chat/[id]', params: { id } });
    } finally {
      setBusy(false);
    }
  };

  return (
    <View style={styles.screen}>
      <View style={styles.top}>
        <Input placeholder="Search by name" value={search} onChangeText={setSearch} autoFocus />
        <View style={styles.switchRow}>
          <Text style={styles.label}>Create a group</Text>
          <Switch value={groupMode} onValueChange={setGroupMode} />
        </View>
        {groupMode ? (
          <>
            <Input placeholder="Group name" value={groupName} onChangeText={setGroupName} />
            <Button
              title={`Create group (${selected.length} selected)`}
              onPress={makeGroup}
              loading={busy}
              disabled={selected.length < 2}
            />
          </>
        ) : null}
      </View>
      <FlatList
        data={results}
        keyExtractor={(u) => u.uid}
        keyboardShouldPersistTaps="handled"
        renderItem={({ item }) => {
          const picked = selected.some((u) => u.uid === item.uid);
          return (
            <Pressable style={styles.row} onPress={() => open(item)}>
              <Avatar name={item.displayName} size={40} online={item.online} />
              <View style={{ flex: 1 }}>
                <Text style={styles.name}>{item.displayName}</Text>
                <Text style={styles.contact}>{item.contact}</Text>
              </View>
              {groupMode ? (
                <Ionicons name={picked ? 'checkbox' : 'square-outline'} size={22} color={colors.primary} />
              ) : null}
            </Pressable>
          );
        }}
        ListEmptyComponent={<Text style={styles.empty}>No people found</Text>}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.card },
  top: { padding: 16, gap: 12 },
  switchRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  label: { fontSize: 15, color: colors.text },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 16, paddingVertical: 10 },
  name: { fontSize: 16, color: colors.text, fontWeight: '500' },
  contact: { fontSize: 13, color: colors.muted },
  empty: { textAlign: 'center', color: colors.muted, marginTop: 32 },
});
