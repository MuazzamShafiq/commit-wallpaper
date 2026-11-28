import { Pressable, StyleSheet, Text, View } from 'react-native';

import type { WallpaperTarget } from '../../modules/wallpaper-engine';
import { colors } from '../theme/colors';

const OPTIONS: { value: WallpaperTarget; label: string }[] = [
  { value: 'lock', label: 'Lock screen' },
  { value: 'home', label: 'Home screen' },
  { value: 'both', label: 'Both' },
];

type Props = {
  value: WallpaperTarget;
  onChange: (value: WallpaperTarget) => void;
  disabled?: boolean;
};

export function TargetPicker({ value, onChange, disabled }: Props) {
  return (
    <View style={styles.container} accessibilityRole="radiogroup">
      {OPTIONS.map((option) => {
        const selected = option.value === value;
        return (
          <Pressable
            key={option.value}
            accessibilityRole="radio"
            accessibilityState={{ selected, disabled }}
            disabled={disabled}
            onPress={() => onChange(option.value)}
            style={[styles.option, selected && styles.selected]}
          >
            <Text style={[styles.label, selected && styles.selectedLabel]}>{option.label}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    backgroundColor: colors.surface,
    borderRadius: 12,
    padding: 4,
    gap: 4,
  },
  option: {
    paddingVertical: 10,
    paddingHorizontal: 14,
    borderRadius: 9,
  },
  selected: {
    backgroundColor: colors.dotFuture,
  },
  label: {
    color: colors.textMuted,
    fontSize: 14,
    fontWeight: '500',
  },
  selectedLabel: {
    color: colors.textPrimary,
  },
});
