import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { type WallpaperDesign, renderYear } from '../../modules/wallpaper-engine';
import { colors } from '../theme/colors';

/** Dev-only: renders every day of a year for visual QA (see scripts/pull-renders.mjs). */
export function DevTools({ design }: { design: WallpaperDesign }) {
  const [status, setStatus] = useState<string | null>(null);

  async function renderAllDays(year: number) {
    setStatus(`Rendering ${year} (${design})…`);
    try {
      const result = await renderYear(year, design);
      setStatus(`Rendered ${result.count} days of ${year} (${design})`);
    } catch (e) {
      setStatus(`Failed: ${String(e)}`);
    }
  }

  return (
    <View style={styles.container}>
      <Text style={styles.label}>Dev: render every day for QA</Text>
      <View style={styles.row}>
        {[new Date().getFullYear(), 2028].map((year) => (
          <Pressable key={year} style={styles.button} onPress={() => renderAllDays(year)}>
            <Text style={styles.buttonText}>{year}</Text>
          </Pressable>
        ))}
      </View>
      {status && <Text style={styles.label}>{status}</Text>}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    gap: 6,
  },
  row: {
    flexDirection: 'row',
    gap: 10,
  },
  label: {
    color: colors.textMuted,
    fontSize: 11,
  },
  button: {
    borderColor: colors.dotFuture,
    borderWidth: 1,
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 4,
  },
  buttonText: {
    color: colors.textMuted,
    fontSize: 12,
  },
});
