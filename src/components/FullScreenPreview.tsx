import { useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Dimensions,
  Image,
  Modal,
  PanResponder,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';

import type {
  RenderedImage,
  ThemeCatalog,
  ThemeChoice,
  WallpaperDesign,
  WallpaperTarget,
} from '../../modules/wallpaper-engine';
import { DESIGN_OPTIONS, TARGET_OPTIONS } from '../options';
import { colors } from '../theme/colors';
import { CloseIcon } from './Icons';
import { SegmentedControl } from './SegmentedControl';
import { Chip, Swatch, familyOf } from './ThemeOptions';

type Tab = 'background' | 'texture' | 'accent';

const TABS: { value: Tab; label: string }[] = [
  { value: 'background', label: 'Background' },
  { value: 'texture', label: 'Texture' },
  { value: 'accent', label: 'Color' },
];

/** A downward swipe longer than this closes the preview. */
const CLOSE_SWIPE = 120;

type Props = {
  visible: boolean;
  preview: RenderedImage | null;
  /** A new render is on its way; the current image stays until it arrives. */
  rendering: boolean;
  catalog: ThemeCatalog;
  theme: ThemeChoice;
  onThemeChange: (theme: ThemeChoice) => void;
  design: WallpaperDesign;
  onDesignChange: (design: WallpaperDesign) => void;
  target: WallpaperTarget;
  onTargetChange: (target: WallpaperTarget) => void;
  onSetWallpaper: () => void;
  applying: boolean;
  statusMessage: string | null;
  onClose: () => void;
};

/**
 * The wallpaper at full screen, pixel for pixel (the render is the screen's exact size), with the
 * system bars drawn over it like a real lock screen. Tap to hide or show the controls; swipe down,
 * press back or tap ✕ to close.
 */
export function FullScreenPreview({
  visible,
  preview,
  rendering,
  catalog,
  theme,
  onThemeChange,
  design,
  onDesignChange,
  target,
  onTargetChange,
  onSetWallpaper,
  applying,
  statusMessage,
  onClose,
}: Props) {
  const [controlsVisible, setControlsVisible] = useState(true);
  const [tab, setTab] = useState<Tab>('texture');
  const screen = Dimensions.get('screen');
  const family = familyOf(catalog, theme);
  const backdrop = catalog.backgrounds.find((b) => b.id === theme.background)?.color;
  const set = (patch: Partial<ThemeChoice>) => onThemeChange({ ...theme, ...patch });

  // On the wallpaper itself: a tap toggles the controls, a swipe down closes.
  const gestures = useMemo(
    () =>
      PanResponder.create({
        onStartShouldSetPanResponder: () => true,
        onPanResponderRelease: (_, { dx, dy }) => {
          if (dy > CLOSE_SWIPE) onClose();
          else if (Math.abs(dx) < 10 && Math.abs(dy) < 10) setControlsVisible((v) => !v);
        },
      }),
    [onClose],
  );

  return (
    <Modal
      visible={visible}
      animationType="fade"
      statusBarTranslucent
      navigationBarTranslucent
      onRequestClose={onClose}
    >
      <View style={styles.root} {...gestures.panHandlers}>
        {preview && (
          <Image
            source={{ uri: preview.uri }}
            style={{ width: screen.width, height: screen.height }}
            resizeMode="cover"
            accessibilityLabel="Full-screen preview of the wallpaper"
          />
        )}
      </View>

      {controlsVisible && (
        <>
          {/* Actions live at the top, so the bottom panel stays short and never covers the footer. */}
          <View style={styles.topBar} pointerEvents="box-none">
            {rendering ? <ActivityIndicator color={colors.textPrimary} /> : <View />}
            <View style={styles.actions}>
              <Pressable
                accessibilityRole="button"
                disabled={applying}
                onPress={onSetWallpaper}
                style={({ pressed }) => [styles.setButton, (pressed || applying) && styles.pressed]}
              >
                {applying ? (
                  <ActivityIndicator color={colors.textPrimary} size="small" />
                ) : (
                  <Text style={styles.setButtonText}>Set wallpaper</Text>
                )}
              </Pressable>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Close full-screen preview"
                onPress={onClose}
                style={styles.roundButton}
                hitSlop={12}
              >
                <CloseIcon />
              </Pressable>
            </View>
          </View>
          {/* The top of the wallpaper is left empty for the lock-screen clock, so these cover nothing of the design. */}
          <View style={styles.topPickers} pointerEvents="box-none">
            <SegmentedControl
              compact
              accessibilityLabel="Design"
              options={DESIGN_OPTIONS}
              value={design}
              onChange={onDesignChange}
              disabled={applying}
            />
            <SegmentedControl
              compact
              accessibilityLabel="Where to set the wallpaper"
              options={TARGET_OPTIONS}
              value={target}
              onChange={onTargetChange}
              disabled={applying}
            />
          </View>
          {statusMessage && (
            <View style={styles.toast} pointerEvents="none">
              <Text style={styles.status}>{statusMessage}</Text>
            </View>
          )}

          <View style={styles.panel}>
            <View style={styles.tabs} accessibilityRole="tablist">
              {TABS.map((t) => (
                <Pressable
                  key={t.value}
                  accessibilityRole="tab"
                  accessibilityState={{ selected: t.value === tab }}
                  onPress={() => setTab(t.value)}
                  style={[styles.tab, t.value === tab && styles.tabSelected]}
                >
                  <Text style={[styles.tabText, t.value === tab && styles.tabTextSelected]}>
                    {t.label}
                  </Text>
                </Pressable>
              ))}
            </View>

            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.options}
              accessibilityRole="radiogroup"
            >
              {tab === 'background' &&
                catalog.backgrounds.map((b) => (
                  <Swatch
                    key={b.id}
                    label={b.label}
                    color={b.color}
                    selected={b.id === theme.background}
                    disabled={applying}
                    onPress={() => set({ background: b.id })}
                  />
                ))}
              {tab === 'texture' &&
                catalog.textures.map((t) => (
                  <Chip
                    key={t.id}
                    label={t.label}
                    selected={t.id === theme.texture}
                    disabled={applying}
                    onPress={() => set({ texture: t.id })}
                  />
                ))}
              {tab === 'accent' &&
                catalog.accents.map((a) => (
                  <Swatch
                    key={a.id}
                    label={a.label}
                    color={family === 'dark' ? a.onDark : a.onLight}
                    backdrop={backdrop}
                    selected={a.id === theme.accent}
                    disabled={applying}
                    onPress={() => set({ accent: a.id })}
                  />
                ))}
            </ScrollView>
          </View>
        </>
      )}
    </Modal>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: colors.background,
  },
  topBar: {
    position: 'absolute',
    top: 48,
    left: 20,
    right: 20,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  actions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  // Ends at ~22% of the screen height, above the first row of the grid (~28%).
  topPickers: {
    position: 'absolute',
    top: 100,
    left: 0,
    right: 0,
    alignItems: 'center',
    gap: 8,
  },
  toast: {
    position: 'absolute',
    top: 196,
    alignSelf: 'center',
    backgroundColor: 'rgba(0,0,0,0.7)',
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 8,
  },
  roundButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: 'rgba(0,0,0,0.55)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  // Short enough to sit below the footer, which ends at ~76% of the screen height.
  panel: {
    position: 'absolute',
    left: 12,
    right: 12,
    bottom: 52,
    backgroundColor: 'rgba(12,12,12,0.86)',
    borderRadius: 20,
    paddingVertical: 10,
    paddingHorizontal: 12,
    gap: 8,
  },
  tabs: {
    flexDirection: 'row',
    gap: 6,
  },
  tab: {
    flex: 1,
    paddingVertical: 6,
    borderRadius: 10,
    alignItems: 'center',
  },
  tabSelected: {
    backgroundColor: colors.dotFuture,
  },
  tabText: {
    color: colors.textMuted,
    fontSize: 14,
    fontWeight: '500',
  },
  tabTextSelected: {
    color: colors.textPrimary,
  },
  options: {
    gap: 10,
    alignItems: 'center',
    paddingVertical: 2,
  },
  status: {
    color: colors.success,
    fontSize: 13,
    textAlign: 'center',
  },
  setButton: {
    backgroundColor: colors.accent,
    borderRadius: 20,
    height: 40,
    minWidth: 130,
    paddingHorizontal: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pressed: {
    opacity: 0.7,
  },
  setButtonText: {
    color: colors.textPrimary,
    fontSize: 14,
    fontWeight: '700',
  },
});
