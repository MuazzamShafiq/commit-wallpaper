import { Pressable, StyleSheet, Text, View } from 'react-native';

import { colors } from '../theme/colors';

export type SegmentOption<T extends string> = { value: T; label: string };

type Props<T extends string> = {
  options: SegmentOption<T>[];
  value: T;
  onChange: (value: T) => void;
  disabled?: boolean;
  accessibilityLabel?: string;
  /** Smaller, translucent version for use over the full-screen preview. */
  compact?: boolean;
};

/** A row of mutually exclusive options (radio group), used for the design and target pickers. */
export function SegmentedControl<T extends string>({
  options,
  value,
  onChange,
  disabled,
  accessibilityLabel,
  compact,
}: Props<T>) {
  return (
    <View
      style={[styles.container, compact && styles.containerCompact]}
      accessibilityRole="radiogroup"
      accessibilityLabel={accessibilityLabel}
    >
      {options.map((option) => {
        const selected = option.value === value;
        return (
          <Pressable
            key={option.value}
            accessibilityRole="radio"
            accessibilityState={{ selected, disabled }}
            disabled={disabled}
            onPress={() => onChange(option.value)}
            style={[styles.option, compact && styles.optionCompact, selected && styles.selected]}
          >
            <Text
              style={[
                styles.label,
                compact && styles.labelCompact,
                selected && styles.selectedLabel,
              ]}
            >
              {option.label}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  containerCompact: {
    backgroundColor: 'rgba(12,12,12,0.86)',
    borderRadius: 10,
    padding: 3,
    gap: 3,
  },
  optionCompact: {
    paddingVertical: 7,
    paddingHorizontal: 11,
    borderRadius: 8,
  },
  labelCompact: {
    fontSize: 13,
  },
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
