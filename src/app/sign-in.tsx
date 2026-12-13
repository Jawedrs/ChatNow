import { signInWithEmailAndPassword } from '@react-native-firebase/auth';
import { router } from 'expo-router';
import { useState } from 'react';
import { Alert, KeyboardAvoidingView, Platform, StyleSheet, Text, View } from 'react-native';
import { Button, Input } from '../components/ui';
import { auth } from '../lib/firebase';
import { colors } from '../theme';

export default function SignIn() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);

  const submit = async () => {
    setLoading(true);
    try {
      await signInWithEmailAndPassword(auth, email.trim(), password);
      // No navigation needed: AuthContext updates and Stack.Protected switches screens.
    } catch (e: any) {
      Alert.alert('Sign in failed', e?.message ?? 'Try again');
    } finally {
      setLoading(false);
    }
  };

  return (
    <KeyboardAvoidingView style={styles.screen} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <View style={styles.form}>
        <Text style={styles.logo}>ChatNow</Text>
        <Text style={styles.subtitle}>Real-time chat with friends and groups</Text>
        <Input
          placeholder="Email"
          value={email}
          onChangeText={setEmail}
          autoCapitalize="none"
          keyboardType="email-address"
        />
        <Input placeholder="Password" value={password} onChangeText={setPassword} secureTextEntry />
        <Button title="Sign in" onPress={submit} loading={loading} />
        <Button title="Use phone number instead" variant="link" onPress={() => router.push('/phone')} />
        <Button title="Create an account" variant="link" onPress={() => router.push('/sign-up')} />
      </View>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, justifyContent: 'center', backgroundColor: colors.background },
  form: { padding: 24, gap: 12 },
  logo: { fontSize: 36, fontWeight: '800', color: colors.primary, textAlign: 'center' },
  subtitle: { textAlign: 'center', color: colors.muted, marginBottom: 16 },
});
