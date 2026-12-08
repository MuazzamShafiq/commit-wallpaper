import { StyleSheet, Text, View } from 'react-native';

import { useAccent } from '../theme/accent';
import { colors } from '../theme/colors';

const GRID = 4;
const DOT = 4;
const GAP = 2.5;

/** How far through the year today is, counting today as done (like the wallpaper's footer). */
function yearProgress(now = new Date()): number {
  const year = now.getFullYear();
  const day =
    (Date.UTC(year, now.getMonth(), now.getDate()) - Date.UTC(year, 0, 1)) / 86_400_000 + 1;
  const days = (Date.UTC(year + 1, 0, 1) - Date.UTC(year, 0, 1)) / 86_400_000;
  return day / days;
}

/**
 * The app's name with a tiny live version of the wallpaper beside it: a 4×4 grid filled to today,
 * today in the chosen accent. Matches the app icon's year grid.
 */
export function Wordmark() {
  const accent = useAccent();
  const today = Math.max(1, Math.ceil(yearProgress() * GRID * GRID));

  return (
    <View style={styles.row} accessibilityRole="header" accessibilityLabel="Commit">
      <View style={styles.grid}>
        {Array.from({ length: GRID * GRID }, (_, i) => (
          <View
            key={i}
            style={[
              styles.dot,
              {
                backgroundColor:
                  i + 1 < today ? colors.dotPast : i + 1 === today ? accent : colors.dotFuture,
              },
            ]}
          />
        ))}
      </View>
      <Text style={styles.name}>Commit</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  grid: {
    width: GRID * DOT + (GRID - 1) * GAP,
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: GAP,
  },
  dot: {
    width: DOT,
    height: DOT,
    borderRadius: DOT / 2,
  },
  name: {
    color: colors.textPrimary,
    fontSize: 22,
    fontWeight: '700',
    letterSpacing: 0.2,
  },
});
