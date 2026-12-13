import { signInWithPhoneNumber, type ConfirmationResult } from '@react-native-firebase/auth';
import { useState } from 'react';
import { Alert, StyleSheet, Text, View } from 'react-native';
import { Button, Input } from '../components/ui';
import { auth } from '../lib/firebase';
import { colors } from '../theme';

/**
 * Phone OTP sign-in in two steps:
 * 1. signInWithPhoneNumber sends an SMS and returns a ConfirmationResult.
 * 2. confirmation.confirm(code) signs the user in.
 * React Native Firebase verifies the app natively (Play Integrity / APNs), so no reCAPTCHA is needed.
 * Tip: add test numbers in the Firebase console to try this without real SMS.
 */
export default function PhoneSignIn() {
  const [phone, setPhone] = useState('+91');
  const [code, setCode] = useState('');
  const [confirmation, setConfirmation] = useState<ConfirmationResult | null>(null);
  const [loading, setLoading] = useState(false);

  const sendCode = async () => {
    setLoading(true);
    try {
      setConfirmation(await signInWithPhoneNumber(auth, phone.trim()));
    } catch (e: any) {
      Alert.alert('Could not send code', e?.message ?? 'Check the number and try again');
    } finally {
      setLoading(false);
    }
  };

  const verify = async () => {
    if (!confirmation) return;
    setLoading(true);
    try {
      await confirmation.confirm(code.trim());
    } catch {
      Alert.alert('Wrong code', 'Check the SMS and try again');
    } finally {
      setLoading(false);
    }
  };

  return (
    <View style={styles.form}>
      {!confirmation ? (
        <>
          <Text style={styles.help}>We'll text you a 6-digit code.</Text>
          <Input value={phone} onChangeText={setPhone} keyboardType="phone-pad" autoComplete="tel" />
          <Button title="Send code" onPress={sendCode} loading={loading} />
        </>
      ) : (
        <>
          <Text style={styles.help}>Enter the code sent to {phone}</Text>
          <Input value={code} onChangeText={setCode} keyboardType="number-pad" maxLength={6} autoComplete="sms-otp" />
          <Button title="Verify" onPress={verify} loading={loading} disabled={code.length < 6} />
          <Button title="Change number" variant="link" onPress={() => setConfirmation(null)} />
        </>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  form: { flex: 1, padding: 24, gap: 12, backgroundColor: colors.background },
  help: { color: colors.muted, fontSize: 15 },
});
