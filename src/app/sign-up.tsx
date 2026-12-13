import { createUserWithEmailAndPassword, updateProfile } from '@react-native-firebase/auth';
import { useState } from 'react';
import { Alert, StyleSheet, View } from 'react-native';
import { Button, Input } from '../components/ui';
import { auth } from '../lib/firebase';
import { colors } from '../theme';

export default function SignUp() {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);

  const submit = async () => {
    if (name.trim().length < 2) return Alert.alert('Enter your name');
    setLoading(true);
    try {
      const cred = await createUserWithEmailAndPassword(auth, email.trim(), password);
      // Set the display name before AuthContext creates the users/{uid} profile from it.
      await updateProfile(cred.user, { displayName: name.trim() });
    } catch (e: any) {
      Alert.alert('Sign up failed', e?.message ?? 'Try again');
    } finally {
      setLoading(false);
    }
  };

  return (
    <View style={styles.form}>
      <Input placeholder="Your name" value={name} onChangeText={setName} />
      <Input
        placeholder="Email"
        value={email}
        onChangeText={setEmail}
        autoCapitalize="none"
        keyboardType="email-address"
      />
      <Input placeholder="Password (6+ characters)" value={password} onChangeText={setPassword} secureTextEntry />
      <Button title="Create account" onPress={submit} loading={loading} />
    </View>
  );
}

const styles = StyleSheet.create({ form: { flex: 1, padding: 24, gap: 12, backgroundColor: colors.background } });
