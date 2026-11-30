import type { ReactNode } from 'react';
import { Pressable, ScrollView, StyleSheet, Switch, Text, View } from 'react-native';

import type { LayoutChoice, LayoutLimits } from '../../modules/wallpaper-engine';
import { colors } from '../theme/colors';
import { ChevronIcon, MinusIcon, PlusIcon } from './Icons';

type Props = {
  layout: LayoutChoice;
  limits: LayoutLimits;
  onChange: (layout: LayoutChoice) => void;
  disabled?: boolean;
};

/** "↑ 3" / "↓ 2" for the position, in percent of the screen height. */
function positionText(offset: number): string {
  if (offset === 0) return '0';
  return offset < 0 ? `↑ ${-offset}` : `↓ ${offset}`;
}

function positionSpoken(offset: number): string {
  if (offset === 0) return 'default position';
  return `${Math.abs(offset)} percent ${offset < 0 ? 'higher' : 'lower'}`;
}

/**
 * The Layout tab: Size − / + and Position ↑ / ↓ steppers, a Footer switch and Reset. Same height as
 * the other tabs' option rows, so the switcher keeps its size. Spread evenly when it fits; on narrow
 * screens the row scrolls, like the option rows. Each change re-renders the preview.
 */
export function LayoutControls({ layout, limits, onChange, disabled }: Props) {
  const { size, offset, footer } = layout;
  const isDefault =
    size === limits.defaultSize &&
    offset === limits.defaultOffset &&
    footer === limits.defaultFooter;
  const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value));
  const setSize = (value: number) =>
    onChange({ ...layout, size: clamp(value, limits.minSize, limits.maxSize) });
  const setOffset = (value: number) =>
    onChange({ ...layout, offset: clamp(value, limits.minOffset, limits.maxOffset) });

  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      style={styles.scroll}
      contentContainerStyle={styles.row}
    >
      <Stepper
        label="Size"
        value={`${size}%`}
        spokenValue={`${size} percent`}
        decrease={{
          icon: <MinusIcon size={14} />,
          label: 'Smaller',
          enabled: size > limits.minSize,
          onPress: () => setSize(size - limits.sizeStep),
        }}
        increase={{
          icon: <PlusIcon size={14} />,
          label: 'Bigger',
          enabled: size < limits.maxSize,
          onPress: () => setSize(size + limits.sizeStep),
        }}
        disabled={disabled}
      />
      <Stepper
        label="Position"
        value={positionText(offset)}
        spokenValue={positionSpoken(offset)}
        decrease={{
          icon: <ChevronIcon direction="up" size={14} />,
          label: 'Move up',
          enabled: offset > limits.minOffset,
          onPress: () => setOffset(offset - limits.offsetStep),
        }}
        increase={{
          icon: <ChevronIcon direction="down" size={14} />,
          label: 'Move down',
          enabled: offset < limits.maxOffset,
          onPress: () => setOffset(offset + limits.offsetStep),
        }}
        disabled={disabled}
      />
      <View style={styles.item}>
        <View style={styles.control}>
          <Switch
            accessibilityLabel="Show the days-left line"
            value={footer}
            onValueChange={(value) => onChange({ ...layout, footer: value })}
            disabled={disabled}
            trackColor={{ false: colors.dotFuture, true: colors.accent }}
            thumbColor={colors.textPrimary}
          />
        </View>
        <Text style={styles.label}>Footer</Text>
      </View>
      <View style={styles.item}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Reset size, position and footer"
          accessibilityState={{ disabled: disabled || isDefault }}
          disabled={disabled || isDefault}
          onPress={() =>
            onChange({
              size: limits.defaultSize,
              offset: limits.defaultOffset,
              footer: limits.defaultFooter,
            })
          }
          style={({ pressed }) => [
            styles.reset,
            isDefault && styles.inactive,
            pressed && styles.pressed,
          ]}
        >
          <Text style={styles.resetText}>Reset</Text>
        </Pressable>
      </View>
    </ScrollView>
  );
}

type StepButton = { icon: ReactNode; label: string; enabled: boolean; onPress: () => void };

type StepperProps = {
  label: string;
  value: string;
  spokenValue: string;
  decrease: StepButton;
  increase: StepButton;
  disabled?: boolean;
};

function Stepper({ label, value, spokenValue, decrease, increase, disabled }: StepperProps) {
  const button = (step: StepButton) => {
    const off = disabled || !step.enabled;
    return (
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={step.label}
        accessibilityState={{ disabled: off }}
        disabled={off}
        onPress={step.onPress}
        hitSlop={4}
        style={({ pressed }) => [styles.button, off && styles.inactive, pressed && styles.pressed]}
      >
        {step.icon}
      </Pressable>
    );
  };

  return (
    <View style={styles.item}>
      <View style={styles.stepper}>
        {button(decrease)}
        <Text
          style={styles.value}
          accessibilityLabel={`${label}: ${spokenValue}`}
          accessibilityLiveRegion="polite"
        >
          {value}
        </Text>
        {button(increase)}
      </View>
      <Text style={styles.label}>{label}</Text>
    </View>
  );
}

const HEIGHT = 32;

const styles = StyleSheet.create({
  scroll: {
    flex: 1,
  },
  row: {
    flexGrow: 1,
    flexDirection: 'row',
    justifyContent: 'space-evenly',
    alignItems: 'flex-start',
    gap: 10,
  },
  control: {
    height: HEIGHT,
    justifyContent: 'center',
  },
  item: {
    alignItems: 'center',
    gap: 4,
    paddingTop: 4,
  },
  stepper: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  button: {
    width: 34,
    height: HEIGHT,
    borderRadius: 10,
    backgroundColor: colors.dotFuture,
    alignItems: 'center',
    justifyContent: 'center',
  },
  inactive: {
    opacity: 0.35,
  },
  pressed: {
    opacity: 0.6,
  },
  value: {
    width: 46,
    textAlign: 'center',
    color: colors.textPrimary,
    fontSize: 14,
    fontWeight: '600',
    fontVariant: ['tabular-nums'],
  },
  label: {
    color: colors.textMuted,
    fontSize: 11,
  },
  reset: {
    height: HEIGHT,
    paddingHorizontal: 10,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: colors.dotFuture,
    alignItems: 'center',
    justifyContent: 'center',
  },
  resetText: {
    color: colors.textPrimary,
    fontSize: 13,
    fontWeight: '600',
  },
});
