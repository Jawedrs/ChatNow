export const colors = {
  primary: '#0EA5E9',
  primaryDark: '#0369A1',
  bubbleMine: '#0EA5E9',
  bubbleTheirs: '#FFFFFF',
  text: '#0F172A',
  muted: '#64748B',
  border: '#E2E8F0',
  background: '#F1F5F9',
  card: '#FFFFFF',
  online: '#22C55E',
  danger: '#DC2626',
};

export function formatTime(date?: Date | null) {
  if (!date) return '';
  const h = date.getHours();
  const m = String(date.getMinutes()).padStart(2, '0');
  return `${h % 12 || 12}:${m} ${h < 12 ? 'AM' : 'PM'}`;
}

export function formatLastSeen(date?: Date | null) {
  if (!date) return 'offline';
  const mins = Math.round((Date.now() - date.getTime()) / 60000);
  if (mins < 1) return 'last seen just now';
  if (mins < 60) return `last seen ${mins} min ago`;
  if (mins < 60 * 24) return `last seen today at ${formatTime(date)}`;
  return `last seen ${date.toLocaleDateString()}`;
}
