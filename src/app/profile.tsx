import * as Updates from 'expo-updates';
import { useState } from 'react';
import { Alert, StyleSheet, Text, View } from 'react-native';
import { Avatar } from '../components/Avatar';
import { Button, Input } from '../components/ui';
import { useAuth } from '../context/AuthContext';
import { colors } from '../theme';

export default function Profile() {
  const { profile, updateName, signOut } = useAuth();
  const [name, setName] = useState(profile?.displayName ?? '');

  // EAS Update: download a newer JS bundle published with `eas update` and restart into it.
  const checkForUpdate = async () => {
    if (__DEV__) return Alert.alert('Updates', 'Over-the-air updates work in preview and production builds.');
    try {
      const result = await Updates.checkForUpdateAsync();
      if (!result.isAvailable) return Alert.alert('Up to date', 'You have the latest version.');
      await Updates.fetchUpdateAsync();
      await Updates.reloadAsync();
    } catch (e: any) {
      Alert.alert('Update failed', e?.message ?? 'Try again later');
    }
  };

  return (
    <View style={styles.screen}>
      <View style={{ alignItems: 'center', gap: 8 }}>
        <Avatar name={profile?.displayName ?? '?'} size={88} />
        <Text style={styles.contact}>{profile?.contact}</Text>
      </View>
      <Input value={name} onChangeText={setName} placeholder="Display name" />
      <Button title="Save name" onPress={() => updateName(name.trim())} disabled={name.trim().length < 2} />
      <Button title="Check for updates" variant="link" onPress={checkForUpdate} />
      <Text style={styles.meta}>
        Channel: {Updates.channel ?? 'dev'} · Runtime: {Updates.runtimeVersion ?? 'dev'}
      </Text>
      <Button title="Sign out" variant="link" onPress={signOut} style={{ marginTop: 'auto' }} />
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, padding: 24, gap: 14, backgroundColor: colors.background },
  contact: { color: colors.muted, fontSize: 15 },
  meta: { textAlign: 'center', fontSize: 12, color: colors.muted },
});
