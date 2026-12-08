import { Pressable, StyleSheet, Switch, Text, View } from 'react-native';

import type { AutoUpdateStatus } from '../../modules/wallpaper-engine';
import { useAccent } from '../theme/accent';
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

const REASONS: Record<string, string> = {
  alarm: 'midnight update',
  manual: 'set from the app',
  boot: 'after a restart',
  'app-updated': 'after an app update',
  'time-changed': 'after a time change',
  'locale-changed': 'after a region change',
  'permission-changed': 'after a permission change',
  'catch-up': 'catch-up check',
  'app-open': 'when the app opened',
};

/**
 * The most recent time the wallpaper actually changed, from the update log
 * ("2026-11-29 00:00:05 · alarm · updated"), e.g. "Last updated: Sun 29 Nov, 00:00 (midnight update)".
 */
function describeLastUpdate(log: string[]): string | null {
  const entry = log.find((line) => {
    const result = line.split(' · ')[2] ?? '';
    return result === 'updated' || result.startsWith('set from app');
  });
  if (!entry) return null;
  const [stamp, reason] = entry.split(' · ');
  const at = new Date(stamp.replace(' ', 'T'));
  if (Number.isNaN(at.getTime())) return null;
  const day = at.toLocaleDateString(undefined, {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
  });
  const time = at.toLocaleTimeString(undefined, { hour: '2-digit', minute: '2-digit' });
  return `Last updated: ${day}, ${time} (${REASONS[reason] ?? reason})`;
}

/** The daily midnight update: on/off, when it runs next, and the exact-alarm permission. */
export function AutoUpdateCard({ status, onToggle, onAllowExactAlarms }: Props) {
  const accent = useAccent();
  const needsExactAlarms = status.enabled && status.active && !status.exactAlarmsAllowed;

  return (
    <View style={styles.card}>
      <View style={styles.row}>
        <Text style={styles.title}>Update every day at midnight</Text>
        <Switch
          accessibilityLabel="Update every day at midnight"
          value={status.enabled}
          onValueChange={onToggle}
          trackColor={{ false: colors.dotFuture, true: accent }}
          thumbColor={colors.textPrimary}
        />
      </View>
      <Text style={styles.detail}>{describeNextUpdate(status)}</Text>
      {describeLastUpdate(status.log) && (
        <Text style={styles.detail}>{describeLastUpdate(status.log)}</Text>
      )}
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
