import { StatusBar } from 'expo-status-bar';
import { StyleSheet, Text, View } from 'react-native';

import { getYearProgress } from './src/lib/yearProgress';
import { colors } from './src/theme/colors';

export default function App() {
  const { year, dayOfYear, totalDays, daysLeft, percentComplete } = getYearProgress();

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Commit</Text>
      <Text style={styles.subtitle}>
        Day {dayOfYear} of {totalDays} · {year}
      </Text>
      <Text style={styles.footer}>
        <Text style={styles.accent}>{daysLeft} days left</Text> · {percentComplete}% complete
      </Text>
      <StatusBar style="light" />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 12,
  },
  title: {
    color: colors.accent,
    fontSize: 48,
    fontWeight: '700',
  },
  subtitle: {
    color: colors.textPrimary,
    fontSize: 18,
  },
  footer: {
    color: colors.textMuted,
    fontSize: 14,
  },
  accent: {
    color: colors.accent,
  },
});
