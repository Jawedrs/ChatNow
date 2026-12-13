import { StyleSheet, Text, View } from 'react-native';
import { colors } from '../theme';

const palette = ['#0EA5E9', '#8B5CF6', '#F97316', '#10B981', '#EC4899', '#6366F1'];

/** Coloured circle with initials; the colour is derived from the name so it stays stable. */
export function Avatar({ name, size = 44, online }: { name: string; size?: number; online?: boolean }) {
  const initials = name
    .split(' ')
    .map((p) => p[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();
  const bg = palette[[...name].reduce((n, c) => n + c.charCodeAt(0), 0) % palette.length];
  return (
    <View style={{ width: size, height: size }}>
      <View style={[styles.circle, { width: size, height: size, borderRadius: size / 2, backgroundColor: bg }]}>
        <Text style={[styles.text, { fontSize: size * 0.38 }]}>{initials}</Text>
      </View>
      {online ? <View style={styles.dot} /> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  circle: { alignItems: 'center', justifyContent: 'center' },
  text: { color: '#fff', fontWeight: '700' },
  dot: {
    position: 'absolute',
    right: 0,
    bottom: 0,
    width: 12,
    height: 12,
    borderRadius: 6,
    backgroundColor: colors.online,
    borderWidth: 2,
    borderColor: '#fff',
  },
});
