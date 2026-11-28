import { Pressable, StyleSheet, Switch, Text, View } from 'react-native';

import type { AutoUpdateStatus } from '../../modules/wallpaper-engine';
import { colors } from '../theme/colors';

type Props = {
  status: AutoUpdateStatus;
  onToggle: (enabled: boolean) => void;
  onAllowExactAlarms: () => void;
};

function describeNextUpdate(status: AutoUpdateStatus): string {
  if (!status.enabled) return 'Off. The wallpaper stays as it is.';
  if (!status.active) return 'Starts after you set the wallpaper once.';
  if (status.nextUpdateAt == null) return 'Scheduling…';
  const next = new Date(status.nextUpdateAt);
  const day = next.toLocaleDateString(undefined, {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
  });
  const time = next.toLocaleTimeString(undefined, { hour: '2-digit', minute: '2-digit' });
  return `Next update: ${day}, ${time}`;
}

/** The daily midnight update: on/off, when it runs next, and the exact-alarm permission. */
export function AutoUpdateCard({ status, onToggle, onAllowExactAlarms }: Props) {
  const needsExactAlarms = status.enabled && status.active && !status.exactAlarmsAllowed;

  return (
    <View style={styles.card}>
      <View style={styles.row}>
        <Text style={styles.title}>Update every day at midnight</Text>
        <Switch
          accessibilityLabel="Update every day at midnight"
          value={status.enabled}
          onValueChange={onToggle}
          trackColor={{ false: colors.dotFuture, true: colors.accent }}
          thumbColor={colors.textPrimary}
        />
      </View>
      <Text style={styles.detail}>{describeNextUpdate(status)}</Text>
      {needsExactAlarms && (
        <Pressable accessibilityRole="button" onPress={onAllowExactAlarms}>
          <Text style={styles.warning}>
            Updates may arrive late. Tap to allow &quot;Alarms &amp; reminders&quot; for on-time
            updates.
          </Text>
        </Pressable>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.surface,
    borderRadius: 14,
    paddingHorizontal: 16,
    paddingVertical: 12,
    gap: 4,
    width: 320,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  title: {
    color: colors.textPrimary,
    fontSize: 15,
    fontWeight: '600',
  },
  detail: {
    color: colors.textMuted,
    fontSize: 13,
  },
  warning: {
    color: colors.accent,
    fontSize: 13,
    marginTop: 4,
  },
});
