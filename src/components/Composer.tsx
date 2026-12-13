import { Ionicons } from '@expo/vector-icons';
import { useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, TextInput, View } from 'react-native';
import { colors } from '../theme';

interface Props {
  onSend: (text: string) => void;
  onPickImage: () => void;
  onType: () => void;
  uploading: boolean;
}

export function Composer({ onSend, onPickImage, onType, uploading }: Props) {
  const [text, setText] = useState('');
  const send = () => {
    if (!text.trim()) return;
    onSend(text);
    setText('');
  };
  return (
    <View style={styles.bar}>
      <Pressable onPress={onPickImage} disabled={uploading} hitSlop={8} accessibilityLabel="Send a photo">
        {uploading ? (
          <ActivityIndicator color={colors.primary} />
        ) : (
          <Ionicons name="image-outline" size={26} color={colors.primary} />
        )}
      </Pressable>
      <TextInput
        style={styles.input}
        value={text}
        onChangeText={(t) => {
          setText(t);
          onType();
        }}
        placeholder="Message"
        placeholderTextColor={colors.muted}
        multiline
      />
      <Pressable
        onPress={send}
        disabled={!text.trim()}
        style={[styles.send, !text.trim() && { opacity: 0.4 }]}
        accessibilityLabel="Send"
      >
        <Ionicons name="send" size={18} color="#fff" />
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  bar: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: 10,
    paddingHorizontal: 12,
    paddingVertical: 8,
    backgroundColor: colors.card,
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
  input: {
    flex: 1,
    maxHeight: 120,
    minHeight: 40,
    backgroundColor: colors.background,
    borderRadius: 20,
    paddingHorizontal: 14,
    paddingTop: 10,
    paddingBottom: 10,
    fontSize: 16,
    color: colors.text,
  },
  send: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
