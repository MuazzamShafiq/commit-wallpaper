import { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Animated,
  Easing,
  Image,
  Pressable,
  StyleSheet,
  Text,
  View,
  useWindowDimensions,
} from 'react-native';

import type { RenderedImage, WallpaperTarget } from '../../modules/wallpaper-engine';
import { textOn, useAccent, withAlpha } from '../theme/accent';
import { colors } from '../theme/colors';
import { CheckIcon } from './Icons';

const TARGETS: { value: WallpaperTarget; label: string; action: string }[] = [
  { value: 'lock', label: 'Lock screen', action: 'Set on lock screen' },
  { value: 'home', label: 'Home screen', action: 'Set on home screen' },
  { value: 'both', label: 'Both', action: 'Set on both screens' },
];

/** How long "Wallpaper set" stays visible before the dialog closes itself. */
const SUCCESS_CLOSE_DELAY = 1200;

/** Height of the small phones in the option tiles. */
const PHONE_HEIGHT = 104;

type Props = {
  target: WallpaperTarget;
  onTargetChange: (target: WallpaperTarget) => void;
  /** Resolves true when the wallpaper was set. */
  onConfirm: () => Promise<boolean>;
  /** Shown when setting fails. */
  errorMessage: string | null;
  onDismiss: () => void;
  /** The wallpaper about to be set, shown inside the option tiles. */
  preview: RenderedImage | null;
  /** A light background: the drawn clock and icons turn dark, like Android's own. */
  lightWallpaper: boolean;
};

/**
 * Asks where to set the wallpaper, with each choice drawn as a small phone showing the actual
 * wallpaper: under a lock-screen clock, under home-screen icons, or both. Drawn as an overlay (inside
 * the full-screen preview too, not a second Modal), so the wallpaper stays visible, dimmed, behind it.
 * Mount it only while open, so every opening starts fresh.
 */
export function SetWallpaperDialog({
  target,
  onTargetChange,
  onConfirm,
  errorMessage,
  onDismiss,
  preview,
  lightWallpaper,
}: Props) {
  const accent = useAccent();
  const window = useWindowDimensions();
  const [state, setState] = useState<'idle' | 'applying' | 'done' | 'failed'>('idle');
  const [appear] = useState(() => new Animated.Value(0));

  useEffect(() => {
    Animated.timing(appear, {
      toValue: 1,
      duration: 180,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: true,
    }).start();
  }, [appear]);

  useEffect(() => {
    if (state !== 'done') return;
    const timer = setTimeout(onDismiss, SUCCESS_CLOSE_DELAY);
    return () => clearTimeout(timer);
  }, [state, onDismiss]);

  const busy = state === 'applying' || state === 'done';
  const onAccent = textOn(accent);
  const action = TARGETS.find((t) => t.value === target)?.action ?? 'Set wallpaper';

  async function confirm() {
    setState('applying');
    setState((await onConfirm()) ? 'done' : 'failed');
  }

  return (
    <Animated.View style={[styles.overlay, { opacity: appear }]}>
      <Pressable
        style={StyleSheet.absoluteFill}
        accessibilityLabel="Close"
        onPress={busy ? undefined : onDismiss}
      />
      <Animated.View
        accessibilityViewIsModal
        style={[
          styles.card,
          { width: Math.min(360, window.width - 32) },
          {
            transform: [
              { scale: appear.interpolate({ inputRange: [0, 1], outputRange: [0.95, 1] }) },
            ],
          },
        ]}
      >
        <View style={styles.heading}>
          <Text style={styles.title}>Set wallpaper</Text>
          <Text style={styles.subtitle}>Where should it go?</Text>
        </View>

        <View accessibilityRole="radiogroup" style={styles.options}>
          {TARGETS.map((t) => {
            const selected = t.value === target;
            return (
              <Pressable
                key={t.value}
                accessibilityRole="radio"
                accessibilityLabel={t.label}
                accessibilityState={{ selected, disabled: busy }}
                disabled={busy}
                onPress={() => onTargetChange(t.value)}
                style={[
                  styles.option,
                  selected && {
                    backgroundColor: withAlpha(accent, 0.12),
                    borderColor: accent,
                  },
                ]}
              >
                <View style={styles.phones}>
                  {t.value === 'both' ? (
                    <>
                      <MiniPhone
                        kind="lock"
                        preview={preview}
                        light={lightWallpaper}
                        height={PHONE_HEIGHT - 12}
                        style={styles.backPhone}
                      />
                      <MiniPhone
                        kind="home"
                        preview={preview}
                        light={lightWallpaper}
                        height={PHONE_HEIGHT - 12}
                        style={styles.frontPhone}
                      />
                    </>
                  ) : (
                    <MiniPhone
                      kind={t.value}
                      preview={preview}
                      light={lightWallpaper}
                      height={PHONE_HEIGHT}
                    />
                  )}
                </View>
                <Text
                  numberOfLines={1}
                  style={[styles.optionLabel, selected && styles.optionLabelSelected]}
                >
                  {t.label}
                </Text>
                {selected && (
                  <View style={[styles.badge, { backgroundColor: accent }]}>
                    <CheckIcon size={9} color={onAccent} />
                  </View>
                )}
              </Pressable>
            );
          })}
        </View>

        {state === 'failed' && errorMessage && <Text style={styles.error}>{errorMessage}</Text>}

        <View style={styles.actions}>
          <Pressable
            accessibilityRole="button"
            accessibilityState={{ disabled: busy, busy: state === 'applying' }}
            disabled={busy}
            onPress={confirm}
            style={({ pressed }) => [
              styles.confirm,
              { backgroundColor: accent },
              pressed && styles.pressed,
            ]}
          >
            {state === 'applying' ? (
              <ActivityIndicator color={onAccent} size="small" />
            ) : state === 'done' ? (
              <View style={styles.doneRow}>
                <CheckIcon size={14} color={onAccent} />
                <Text style={[styles.confirmText, { color: onAccent }]}>Wallpaper set</Text>
              </View>
            ) : (
              <Text style={[styles.confirmText, { color: onAccent }]}>{action}</Text>
            )}
          </Pressable>
          <Pressable
            accessibilityRole="button"
            disabled={busy}
            onPress={onDismiss}
            style={({ pressed }) => [styles.cancel, (pressed || busy) && styles.pressed]}
          >
            <Text style={styles.cancelText}>Cancel</Text>
          </Pressable>
        </View>
      </Animated.View>
    </Animated.View>
  );
}

type MiniPhoneProps = {
  kind: 'lock' | 'home';
  preview: RenderedImage | null;
  light: boolean;
  height: number;
  style?: object;
};

/** A tiny phone showing the wallpaper, with a lock-screen clock or a home screen's icons on top. */
function MiniPhone({ kind, preview, light, height, style }: MiniPhoneProps) {
  const aspectRatio = preview ? preview.width / preview.height : 9 / 20;
  const ink = light ? 'rgba(20,20,20,0.85)' : 'rgba(255,255,255,0.92)';
  const icon = light ? 'rgba(0,0,0,0.42)' : 'rgba(255,255,255,0.55)';
  // Sized from the phone's width: percentages collapse inside this absolutely placed group.
  const width = height * aspectRatio;
  const iconSize = Math.round(width * 0.14);
  const iconGap = Math.round(width * 0.08);
  const appIcon = {
    width: iconSize,
    height: iconSize,
    borderRadius: iconSize * 0.3,
    backgroundColor: icon,
  };
  return (
    <View style={[styles.phone, { height, aspectRatio }, style]}>
      {preview && <Image source={{ uri: preview.uri }} style={styles.phoneImage} />}
      {kind === 'lock' ? (
        <View style={styles.lockClock}>
          <Text style={[styles.lockTime, { color: ink }]}>12:00</Text>
          <View style={[styles.lockDate, { backgroundColor: ink }]} />
        </View>
      ) : (
        <View style={[styles.homeIcons, { gap: iconGap }]}>
          {[0, 1].map((row) => (
            <View key={row} style={[styles.iconRow, { gap: iconGap }]}>
              {[0, 1, 2, 3].map((column) => (
                <View key={column} style={appIcon} />
              ))}
            </View>
          ))}
          <View
            style={[
              styles.dock,
              { width: 4 * iconSize + 3 * iconGap + 4, height: iconSize, backgroundColor: icon },
            ]}
          />
        </View>
      )}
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
    backgroundColor: 'rgba(0,0,0,0.7)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  card: {
    backgroundColor: '#161616',
    borderRadius: 28,
    borderWidth: 1,
    borderColor: colors.hairline,
    padding: 20,
    gap: 18,
  },
  heading: {
    gap: 4,
  },
  title: {
    color: colors.textPrimary,
    fontSize: 20,
    fontWeight: '700',
  },
  subtitle: {
    color: colors.textMuted,
    fontSize: 14,
  },
  options: {
    flexDirection: 'row',
    gap: 10,
  },
  option: {
    flex: 1,
    alignItems: 'center',
    gap: 10,
    paddingTop: 14,
    paddingBottom: 12,
    borderRadius: 18,
    borderWidth: 1.5,
    borderColor: 'transparent',
    backgroundColor: '#1F1F1F',
  },
  phones: {
    height: PHONE_HEIGHT,
    width: '100%',
    alignItems: 'center',
    justifyContent: 'center',
  },
  backPhone: {
    position: 'absolute',
    top: 0,
    left: '14%',
  },
  frontPhone: {
    position: 'absolute',
    bottom: 0,
    right: '14%',
  },
  phone: {
    borderRadius: 9,
    borderWidth: 1.5,
    borderColor: '#3A3A3A',
    backgroundColor: colors.background,
    overflow: 'hidden',
  },
  phoneImage: {
    position: 'absolute',
    width: '100%',
    height: '100%',
  },
  lockClock: {
    position: 'absolute',
    top: '9%',
    left: 0,
    right: 0,
    alignItems: 'center',
    gap: 2,
  },
  lockTime: {
    fontSize: 11,
    fontWeight: '300',
    letterSpacing: 0.3,
  },
  lockDate: {
    width: '30%',
    height: 2,
    borderRadius: 1,
    opacity: 0.5,
  },
  homeIcons: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: '5%',
    alignItems: 'center',
  },
  iconRow: {
    flexDirection: 'row',
  },
  dock: {
    borderRadius: 4,
    marginTop: 2,
  },
  optionLabel: {
    color: colors.textMuted,
    fontSize: 13,
    fontWeight: '600',
  },
  optionLabelSelected: {
    color: colors.textPrimary,
  },
  badge: {
    position: 'absolute',
    top: 8,
    right: 8,
    width: 18,
    height: 18,
    borderRadius: 9,
    alignItems: 'center',
    justifyContent: 'center',
  },
  error: {
    color: colors.accent,
    fontSize: 13,
  },
  actions: {
    gap: 4,
  },
  confirm: {
    height: 50,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  confirmText: {
    fontSize: 16,
    fontWeight: '700',
  },
  doneRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  cancel: {
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cancelText: {
    color: colors.textMuted,
    fontSize: 15,
    fontWeight: '600',
  },
  pressed: {
    opacity: 0.7,
  },
});
