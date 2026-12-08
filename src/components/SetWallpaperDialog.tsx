import { useEffect, useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native';

import type { WallpaperTarget } from '../../modules/wallpaper-engine';
import { textOn, useAccent } from '../theme/accent';
import { colors } from '../theme/colors';

const TARGETS: { value: WallpaperTarget; label: string }[] = [
  { value: 'lock', label: 'Lock screen' },
  { value: 'home', label: 'Home screen' },
  { value: 'both', label: 'Lock and home screens' },
];

/** How long "Wallpaper set" stays visible before the dialog closes itself. */
const SUCCESS_CLOSE_DELAY = 1200;

type Props = {
  target: WallpaperTarget;
  onTargetChange: (target: WallpaperTarget) => void;
  /** Resolves true when the wallpaper was set. */
  onConfirm: () => Promise<boolean>;
  /** Shown when setting fails. */
  errorMessage: string | null;
  onDismiss: () => void;
};

/**
 * Asks where to set the wallpaper, like Android's own "Set wallpaper" dialog. Drawn as an overlay
 * inside the full-screen preview (not a second Modal), so the wallpaper stays visible, dimmed, behind it.
 * Mount it only while open, so every opening starts fresh.
 */
export function SetWallpaperDialog({
  target,
  onTargetChange,
  onConfirm,
  errorMessage,
  onDismiss,
}: Props) {
  const accent = useAccent();
  const [state, setState] = useState<'idle' | 'applying' | 'done' | 'failed'>('idle');

  useEffect(() => {
    if (state !== 'done') return;
    const timer = setTimeout(onDismiss, SUCCESS_CLOSE_DELAY);
    return () => clearTimeout(timer);
  }, [state, onDismiss]);

  const busy = state === 'applying' || state === 'done';

  async function confirm() {
    setState('applying');
    setState((await onConfirm()) ? 'done' : 'failed');
  }

  return (
    <View style={styles.overlay}>
      <Pressable
        style={StyleSheet.absoluteFill}
        accessibilityLabel="Close"
        onPress={busy ? undefined : onDismiss}
      />
      <View style={styles.card} accessibilityViewIsModal>
        <Text style={styles.title}>Set wallpaper</Text>

        <View accessibilityRole="radiogroup" style={styles.options}>
          {TARGETS.map((t) => {
            const selected = t.value === target;
            return (
              <Pressable
                key={t.value}
                accessibilityRole="radio"
                accessibilityState={{ selected, disabled: busy }}
                disabled={busy}
                onPress={() => onTargetChange(t.value)}
                style={styles.option}
              >
                <View style={[styles.radio, selected && { borderColor: accent }]}>
                  {selected && <View style={[styles.radioDot, { backgroundColor: accent }]} />}
                </View>
                <Text style={styles.optionText}>{t.label}</Text>
              </Pressable>
            );
          })}
        </View>

        {state === 'done' && <Text style={styles.success}>Wallpaper set ✓</Text>}
        {state === 'failed' && errorMessage && <Text style={styles.error}>{errorMessage}</Text>}

        <View style={styles.actions}>
          <Pressable
            accessibilityRole="button"
            disabled={busy}
            onPress={onDismiss}
            style={styles.cancel}
          >
            <Text style={styles.cancelText}>Cancel</Text>
          </Pressable>
          <Pressable
            accessibilityRole="button"
            disabled={busy}
            onPress={confirm}
            style={({ pressed }) => [
              styles.confirm,
              { backgroundColor: accent },
              (pressed || busy) && styles.pressed,
            ]}
          >
            {state === 'applying' ? (
              <ActivityIndicator color={textOn(accent)} size="small" />
            ) : (
              <Text style={[styles.confirmText, { color: textOn(accent) }]}>Set</Text>
            )}
          </Pressable>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  overlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(0,0,0,0.6)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  card: {
    width: 300,
    backgroundColor: '#1A1A1A',
    borderRadius: 22,
    padding: 20,
    gap: 14,
  },
  title: {
    color: colors.textPrimary,
    fontSize: 18,
    fontWeight: '700',
  },
  options: {
    gap: 2,
  },
  option: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 10,
  },
  radio: {
    width: 20,
    height: 20,
    borderRadius: 10,
    borderWidth: 2,
    borderColor: colors.textMuted,
    alignItems: 'center',
    justifyContent: 'center',
  },
  radioDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
  },
  optionText: {
    color: colors.textPrimary,
    fontSize: 15,
  },
  success: {
    color: colors.success,
    fontSize: 14,
  },
  error: {
    color: colors.accent,
    fontSize: 13,
  },
  actions: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    alignItems: 'center',
    gap: 8,
  },
  cancel: {
    paddingHorizontal: 16,
    paddingVertical: 10,
  },
  cancelText: {
    color: colors.textMuted,
    fontSize: 15,
    fontWeight: '600',
  },
  confirm: {
    borderRadius: 12,
    minWidth: 90,
    height: 42,
    paddingHorizontal: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pressed: {
    opacity: 0.7,
  },
  confirmText: {
    fontSize: 15,
    fontWeight: '700',
  },
});
