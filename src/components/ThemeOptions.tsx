import { Pressable, StyleSheet, Text, View } from 'react-native';

import type { ThemeCatalog, ThemeChoice } from '../../modules/wallpaper-engine';
import { colors } from '../theme/colors';

/** Background family of the chosen theme, which decides the accent shade that gets drawn. */
export function familyOf(catalog: ThemeCatalog, theme: ThemeChoice): 'dark' | 'light' {
  return catalog.backgrounds.find((b) => b.id === theme.background)?.family ?? 'dark';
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

/** A round color option (radio). Used by the theme picker and the full-screen switcher. */
export function Swatch({ label, color, backdrop, selected, disabled, onPress }: SwatchProps) {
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

type ChipProps = {
  label: string;
  selected: boolean;
  disabled?: boolean;
  onPress: () => void;
};

/** A text option (radio), e.g. a texture. */
export function Chip({ label, selected, disabled, onPress }: ChipProps) {
  return (
    <Pressable
      accessibilityRole="radio"
      accessibilityState={{ selected, disabled }}
      disabled={disabled}
      onPress={onPress}
      style={[styles.chip, selected && styles.chipSelected]}
    >
      <Text style={[styles.chipText, selected && styles.chipTextSelected]}>{label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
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
