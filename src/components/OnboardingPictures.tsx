import type { ReactNode } from 'react';
import { ActivityIndicator, Image, StyleSheet, Text, View } from 'react-native';

import type { RenderedImage } from '../../modules/wallpaper-engine';
import { colors } from '../theme/colors';
import { CheckIcon, CloseIcon } from './Icons';

/**
 * Pictures for the first-run intro: real renders of the wallpaper in a phone frame, with a lock-screen
 * clock drawn on top, plus a drawn copy of a settings page. Nothing here is interactive.
 */

type PhoneProps = {
  image: RenderedImage | null;
  height: number;
  /** Screen width / height, so the frame has the phone's shape before the render arrives. */
  aspectRatio: number;
  /** Drawn over the wallpaper, e.g. a lock-screen clock. */
  children?: ReactNode;
};

/** A phone-shaped frame showing a real render of the wallpaper. */
export function PhoneMock({ image, height, aspectRatio, children }: PhoneProps) {
  return (
    <View
      style={[
        styles.phone,
        { height, width: Math.round(height * aspectRatio), borderRadius: height * 0.06 },
      ]}
    >
      {image ? (
        <Image source={{ uri: image.uri }} style={StyleSheet.absoluteFill} resizeMode="cover" />
      ) : (
        <ActivityIndicator color={colors.accent} />
      )}
      {image && children}
    </View>
  );
}

export type ClockStyle = 'standard' | 'pixel-large' | 'pixel-small';

type ClockProps = {
  variant: ClockStyle;
  /** Height of the phone it's drawn on; text sizes follow it. */
  phoneHeight: number;
  /** "23:59" */
  time: string;
  /** "Tue 1 Dec" */
  date: string;
};

/**
 * A lock-screen clock drawn over a PhoneMock: 'standard' is centered near the top (Samsung and most
 * phones); 'pixel-large' is the Pixel's double-line clock over the middle of the screen (about 34–65%
 * of the height, CONTEXT.md §23); 'pixel-small' is the Pixel's small clock at the top left.
 */
export function LockClock({ variant, phoneHeight: h, time, date }: ClockProps) {
  if (variant === 'pixel-large') {
    const [hours, minutes] = time.split(':');
    const size = h * 0.15;
    return (
      <>
        <Text style={[styles.clockDate, styles.left, { top: h * 0.12, fontSize: h * 0.024 }]}>
          {date}
        </Text>
        <View style={[styles.centered, { top: h * 0.34 }]}>
          <Text style={[styles.clockLarge, { fontSize: size, lineHeight: size * 1.02 }]}>
            {hours}
          </Text>
          <Text style={[styles.clockLarge, { fontSize: size, lineHeight: size * 1.02 }]}>
            {minutes}
          </Text>
        </View>
      </>
    );
  }
  if (variant === 'pixel-small') {
    return (
      <View style={[styles.left, { top: h * 0.1 }]}>
        <Text style={[styles.clockTime, { fontSize: h * 0.055 }]}>{time}</Text>
        <Text style={[styles.clockDate, { fontSize: h * 0.024 }]}>{date}</Text>
      </View>
    );
  }
  return (
    <View style={[styles.centered, { top: h * 0.08 }]}>
      <Text style={[styles.clockTime, { fontSize: h * 0.085 }]}>{time}</Text>
      <Text style={[styles.clockDate, { fontSize: h * 0.024 }]}>{date}</Text>
    </View>
  );
}

/** A label under a picture, optionally marked good (✓) or bad (✗). */
export function Caption({ text, mark }: { text: string; mark?: 'good' | 'bad' }) {
  return (
    <View style={styles.caption}>
      {mark && (
        <View style={[styles.mark, mark === 'good' ? styles.markGood : styles.markBad]}>
          {mark === 'good' ? <CheckIcon size={9} /> : <CloseIcon size={7} />}
        </View>
      )}
      <Text style={styles.captionText}>{text}</Text>
    </View>
  );
}

/** Samsung's selection blue, so the drawn settings page reads as Samsung's own. */
const SAMSUNG_BLUE = '#3E91FF';

const BATTERY_OPTIONS = [
  {
    label: 'Unrestricted',
    detail: 'Allow battery usage in the background without restrictions.',
  },
  { label: 'Optimized', detail: 'Optimize battery usage based on how you use the app.' },
  { label: 'Restricted', detail: 'Limit battery usage while in the background.' },
];

/**
 * A drawn copy of Samsung's App info › Battery page with Unrestricted chosen, so people know what to
 * look for. Text sizes follow `width`.
 */
export function BatterySettingsMock({ width }: { width: number }) {
  const unit = width / 300;
  return (
    <View style={[styles.settingsScreen, { width, borderRadius: 22 * unit, padding: 14 * unit }]}>
      <Text style={[styles.settingsBack, { fontSize: 13 * unit }]}>‹ App info</Text>
      <Text style={[styles.settingsTitle, { fontSize: 24 * unit, marginVertical: 12 * unit }]}>
        Battery
      </Text>
      <View style={[styles.settingsCard, { borderRadius: 18 * unit, padding: 6 * unit }]}>
        {BATTERY_OPTIONS.map((option, i) => {
          const selected = i === 0;
          return (
            <View
              key={option.label}
              style={[
                styles.settingsRow,
                { padding: 10 * unit, gap: 12 * unit, borderRadius: 14 * unit },
                selected && styles.settingsRowHighlight,
              ]}
            >
              <View
                style={[
                  styles.radio,
                  { width: 18 * unit, height: 18 * unit, borderRadius: 9 * unit },
                  selected && styles.radioSelected,
                ]}
              >
                {selected && (
                  <View
                    style={[
                      styles.radioDot,
                      { width: 9 * unit, height: 9 * unit, borderRadius: 4.5 * unit },
                    ]}
                  />
                )}
              </View>
              <View style={styles.settingsText}>
                <Text style={[styles.settingsLabel, { fontSize: 14 * unit }]}>{option.label}</Text>
                <Text style={[styles.settingsDetail, { fontSize: 11 * unit }]}>
                  {option.detail}
                </Text>
              </View>
            </View>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  phone: {
    borderWidth: 1,
    borderColor: colors.dotFuture,
    backgroundColor: colors.background,
    overflow: 'hidden',
    alignItems: 'center',
    justifyContent: 'center',
  },
  centered: {
    position: 'absolute',
    left: 0,
    right: 0,
    alignItems: 'center',
  },
  left: {
    position: 'absolute',
    left: '9%',
  },
  clockTime: {
    color: colors.textPrimary,
    fontWeight: '300',
  },
  clockLarge: {
    color: colors.textPrimary,
    fontWeight: '400',
    textAlign: 'center',
  },
  clockDate: {
    color: '#E6E6E6',
    fontWeight: '500',
  },
  caption: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    height: 24,
  },
  mark: {
    width: 16,
    height: 16,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  markGood: {
    backgroundColor: colors.successBadge,
  },
  markBad: {
    backgroundColor: colors.accent,
  },
  captionText: {
    color: colors.textMuted,
    fontSize: 13,
  },
  settingsScreen: {
    backgroundColor: colors.background,
    borderWidth: 1,
    borderColor: colors.dotFuture,
  },
  settingsBack: {
    color: colors.textMuted,
  },
  settingsTitle: {
    color: colors.textPrimary,
    fontWeight: '600',
  },
  settingsCard: {
    backgroundColor: '#171717',
  },
  settingsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1.5,
    borderColor: 'transparent',
  },
  settingsRowHighlight: {
    borderColor: colors.accent,
  },
  radio: {
    borderWidth: 2,
    borderColor: colors.textMuted,
    alignItems: 'center',
    justifyContent: 'center',
  },
  radioSelected: {
    borderColor: SAMSUNG_BLUE,
  },
  radioDot: {
    backgroundColor: SAMSUNG_BLUE,
  },
  settingsText: {
    flex: 1,
    gap: 2,
  },
  settingsLabel: {
    color: colors.textPrimary,
    fontWeight: '500',
  },
  settingsDetail: {
    color: colors.textMuted,
  },
});
