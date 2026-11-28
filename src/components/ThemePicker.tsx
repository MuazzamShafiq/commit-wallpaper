import { Pressable, StyleSheet, Text, View } from 'react-native';

import type { ThemeCatalog, ThemeChoice } from '../../modules/wallpaper-engine';
import { colors } from '../theme/colors';

type Props = {
  catalog: ThemeCatalog;
  value: ThemeChoice;
  onChange: (value: ThemeChoice) => void;
  disabled?: boolean;
};

/** Mix-and-match theme: background (dark or light), texture, and accent for today's dot and the footer. */
export function ThemePicker({ catalog, value, onChange, disabled }: Props) {
  const background = catalog.backgrounds.find((b) => b.id === value.background);
  const family = background?.family ?? 'dark';
  const set = (patch: Partial<ThemeChoice>) => onChange({ ...value, ...patch });

  return (
    <View style={styles.container}>
      {(['dark', 'light'] as const).map((group) => (
        <View key={group} style={styles.section}>
          <Text style={styles.heading}>
            {group === 'dark' ? 'Dark backgrounds' : 'Light backgrounds'}
          </Text>
          <View style={styles.row} accessibilityRole="radiogroup">
            {catalog.backgrounds
              .filter((b) => b.family === group)
              .map((b) => (
                <Swatch
                  key={b.id}
                  label={b.label}
                  color={b.color}
                  selected={b.id === value.background}
                  disabled={disabled}
                  onPress={() => set({ background: b.id })}
                />
              ))}
          </View>
        </View>
      ))}

      <View style={styles.section}>
        <Text style={styles.heading}>Texture</Text>
        <View style={styles.row} accessibilityRole="radiogroup">
          {catalog.textures.map((t) => {
            const selected = t.id === value.texture;
            return (
              <Pressable
                key={t.id}
                accessibilityRole="radio"
                accessibilityState={{ selected, disabled }}
                disabled={disabled}
                onPress={() => set({ texture: t.id })}
                style={[styles.chip, selected && styles.chipSelected]}
              >
                <Text style={[styles.chipText, selected && styles.chipTextSelected]}>
                  {t.label}
                </Text>
              </Pressable>
            );
          })}
        </View>
      </View>

      <View style={styles.section}>
        <Text style={styles.heading}>Today&apos;s color</Text>
        <View style={styles.row} accessibilityRole="radiogroup">
          {catalog.accents.map((a) => (
            <Swatch
              key={a.id}
              label={a.label}
              // Show the shade that will actually be drawn on the chosen background.
              color={family === 'dark' ? a.onDark : a.onLight}
              backdrop={background?.color}
              selected={a.id === value.accent}
              disabled={disabled}
              onPress={() => set({ accent: a.id })}
            />
          ))}
        </View>
      </View>
    </View>
  );
}

type SwatchProps = {
  label: string;
  color: string;
  /** Shown behind the swatch, so accents are judged on their real background. */
  backdrop?: string;
  selected: boolean;
  disabled?: boolean;
  onPress: () => void;
};

function Swatch({ label, color, backdrop, selected, disabled, onPress }: SwatchProps) {
  return (
    <Pressable
      accessibilityRole="radio"
      accessibilityLabel={label}
      accessibilityState={{ selected, disabled }}
      disabled={disabled}
      onPress={onPress}
      style={[styles.swatchRing, selected && styles.swatchRingSelected]}
    >
      <View style={[styles.swatchBackdrop, backdrop ? { backgroundColor: backdrop } : null]}>
        <View style={[styles.swatch, { backgroundColor: color }]} />
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  container: {
    width: 320,
    gap: 14,
  },
  section: {
    gap: 8,
  },
  heading: {
    color: colors.textMuted,
    fontSize: 12,
    fontWeight: '600',
    textTransform: 'uppercase',
    letterSpacing: 0.6,
  },
  row: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
  },
  swatchRing: {
    padding: 3,
    borderRadius: 22,
    borderWidth: 2,
    borderColor: 'transparent',
  },
  swatchRingSelected: {
    borderColor: colors.textPrimary,
  },
  swatchBackdrop: {
    borderRadius: 17,
    padding: 0,
  },
  swatch: {
    width: 30,
    height: 30,
    borderRadius: 15,
    borderWidth: 1,
    borderColor: '#3A3A3A',
  },
  chip: {
    borderRadius: 16,
    borderWidth: 1,
    borderColor: colors.dotFuture,
    paddingHorizontal: 12,
    paddingVertical: 6,
  },
  chipSelected: {
    backgroundColor: colors.dotFuture,
    borderColor: colors.textMuted,
  },
  chipText: {
    color: colors.textMuted,
    fontSize: 13,
  },
  chipTextSelected: {
    color: colors.textPrimary,
  },
});
