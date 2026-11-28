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
import { DESIGN_OPTIONS } from '../options';
import { colors } from '../theme/colors';
import { CheckIcon, CloseIcon } from './Icons';
import { SegmentedControl } from './SegmentedControl';
import { SetWallpaperDialog } from './SetWallpaperDialog';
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
  /** Resolves true when the wallpaper was set. */
  onSetWallpaper: () => Promise<boolean>;
  applying: boolean;
  /** Error text to show when setting fails. */
  errorMessage: string | null;
  onClose: () => void;
};

/**
 * The wallpaper at full screen, pixel for pixel (the render is the screen's exact size), with the
 * system bars drawn over it like a real lock screen. One slim top row (✕, Year | Months, ✓) and the
 * look switcher at the bottom; ✓ opens a dialog that asks where to set it. Tap the wallpaper to hide
 * the controls; swipe down, press back or tap ✕ to close.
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
  errorMessage,
  onClose,
}: Props) {
  const [controlsVisible, setControlsVisible] = useState(true);
  const [dialogOpen, setDialogOpen] = useState(false);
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

  // Back closes the dialog first, then the preview (unless a set is in progress).
  function handleBack() {
    if (dialogOpen) {
      if (!applying) setDialogOpen(false);
    } else {
      onClose();
    }
  }

  return (
    <Modal
      visible={visible}
      animationType="fade"
      statusBarTranslucent
      navigationBarTranslucent
      onRequestClose={handleBack}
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
          {/* One slim row in the empty area kept for the lock-screen clock: ✕, design, ✓. */}
          <View style={styles.topRow} pointerEvents="box-none">
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Close full-screen preview"
              onPress={onClose}
              style={styles.roundButton}
              hitSlop={12}
            >
              <CloseIcon />
            </Pressable>
            <SegmentedControl
              compact
              accessibilityLabel="Design"
              options={DESIGN_OPTIONS}
              value={design}
              onChange={onDesignChange}
              disabled={applying}
            />
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Set wallpaper"
              onPress={() => setDialogOpen(true)}
              style={[styles.roundButton, styles.applyButton]}
              hitSlop={12}
            >
              <CheckIcon />
            </Pressable>
          </View>
          {rendering && <ActivityIndicator style={styles.spinner} color={colors.textPrimary} />}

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
              style={styles.optionsRow}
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

      {dialogOpen && (
        <SetWallpaperDialog
          target={target}
          onTargetChange={onTargetChange}
          onConfirm={onSetWallpaper}
          errorMessage={errorMessage}
          onDismiss={() => setDialogOpen(false)}
        />
      )}
    </Modal>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: colors.background,
  },
  topRow: {
    position: 'absolute',
    top: 48,
    left: 16,
    right: 16,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  roundButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: 'rgba(0,0,0,0.55)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  applyButton: {
    backgroundColor: colors.accent,
  },
  spinner: {
    position: 'absolute',
    top: 100,
    alignSelf: 'center',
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
  // Fixed height (the 40 dp swatches + 2 dp each side), so the panel keeps its size on every tab:
  // texture chips are shorter than swatches and used to make it shrink.
  optionsRow: {
    height: 44,
    flexGrow: 0,
  },
  // Centered when the options fit; scrolls sideways when they don't.
  options: {
    flexGrow: 1,
    justifyContent: 'center',
    gap: 10,
    alignItems: 'center',
  },
});
