import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import {
  type LayoutChoice,
  type ThemeChoice,
  type WallpaperDesign,
  debugMarkStale,
  renderYear,
  runDailyUpdateNow,
} from '../../modules/wallpaper-engine';
import { colors } from '../theme/colors';

type Props = {
  design: WallpaperDesign;
  theme: ThemeChoice;
  layout: LayoutChoice;
  /** Newest first. */
  log: string[];
  lastCheck: string | null;
  /** Called after an action that changes the auto-update status. */
  onChanged: () => void;
};

/** Dev-only: visual QA renders and tools for testing the midnight update without waiting for midnight. */
export function DevTools({ design, theme, layout, log, lastCheck, onChanged }: Props) {
  const [status, setStatus] = useState<string | null>(null);

  async function run(label: string, action: () => Promise<string>) {
    setStatus(`${label}…`);
    try {
      setStatus(`${label}: ${await action()}`);
    } catch (e) {
      setStatus(`${label} failed: ${String(e)}`);
    }
    onChanged();
  }

  return (
    <View style={styles.container}>
      <Text style={styles.label}>Dev tools</Text>
      <View style={styles.row}>
        {[new Date().getFullYear(), 2028].map((year) => (
          <Pressable
            key={year}
            style={styles.button}
            onPress={() =>
              run(`Render ${year} (${design})`, async () => {
                const result = await renderYear(year, { design, ...theme, ...layout });
                return `${result.count} days`;
              })
            }
          >
            <Text style={styles.buttonText}>{year}</Text>
          </Pressable>
        ))}
        <Pressable style={styles.button} onPress={() => run('Midnight update', runDailyUpdateNow)}>
          <Text style={styles.buttonText}>Run update</Text>
        </Pressable>
        <Pressable
          style={styles.button}
          onPress={() =>
            run('Mark stale', async () => {
              debugMarkStale();
              return 'done';
            })
          }
        >
          <Text style={styles.buttonText}>Mark stale</Text>
        </Pressable>
      </View>
      {status && <Text style={styles.label}>{status}</Text>}
      {lastCheck && <Text style={styles.log}>Last check: {lastCheck}</Text>}
      {log.slice(0, 4).map((entry) => (
        <Text key={entry} style={styles.log}>
          {entry}
        </Text>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    gap: 4,
  },
  row: {
    flexDirection: 'row',
    gap: 8,
  },
  label: {
    color: colors.textMuted,
    fontSize: 11,
  },
  log: {
    color: colors.textMuted,
    fontSize: 10,
    fontFamily: 'monospace',
  },
  button: {
    borderColor: colors.dotFuture,
    borderWidth: 1,
    borderRadius: 8,
    paddingHorizontal: 10,
    paddingVertical: 4,
  },
  buttonText: {
    color: colors.textMuted,
    fontSize: 12,
  },
});
