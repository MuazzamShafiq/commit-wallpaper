import { useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Dimensions,
  Image,
  Modal,
  PanResponder,
  Pressable,
  StyleSheet,
  View,
} from 'react-native';
import { useInsets } from '../insets';

import type {
  LayoutChoice,
  RenderedImage,
  ThemeCatalog,
  ThemeChoice,
  WallpaperDesign,
  WallpaperTarget,
} from '../../modules/wallpaper-engine';
import { DESIGN_OPTIONS } from '../options';
import { textOn, useAccent } from '../theme/accent';
import { colors } from '../theme/colors';
import { CheckIcon, CloseIcon } from './Icons';
import { SegmentedControl } from './SegmentedControl';
import { SetWallpaperDialog } from './SetWallpaperDialog';
import { familyOf } from './ThemeOptions';
import { ThemeSwitcher } from './ThemeSwitcher';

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
  layout: LayoutChoice;
  onLayoutChange: (layout: LayoutChoice) => void;
  /** Sample tiles of each texture on the current background. */
  textureSamples: Record<string, string>;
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
 * same look switcher as the main screen at the bottom; ✓ opens a dialog that asks where to set it.
 * Tap the wallpaper to hide the controls; swipe down, press back or tap ✕ to close.
 */
export function FullScreenPreview({
  visible,
  preview,
  rendering,
  catalog,
  theme,
  onThemeChange,
  layout,
  onLayoutChange,
  textureSamples,
  design,
  onDesignChange,
  target,
  onTargetChange,
  onSetWallpaper,
  applying,
  errorMessage,
  onClose,
}: Props) {
  const accent = useAccent();
  const [controlsVisible, setControlsVisible] = useState(true);
  const [dialogOpen, setDialogOpen] = useState(false);
  const screen = Dimensions.get('screen');
  const insets = useInsets();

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
          <View style={[styles.topRow, { top: insets.top + 12 }]} pointerEvents="box-none">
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
              style={[styles.roundButton, { backgroundColor: accent }]}
              hitSlop={12}
            >
              <CheckIcon color={textOn(accent)} />
            </Pressable>
          </View>
          {rendering && (
            <ActivityIndicator
              style={[styles.spinner, { top: insets.top + 64 }]}
              color={colors.textPrimary}
            />
          )}

          {/* Short enough to sit below the footer, which ends at ~76% of the screen height at the
              default layout. A layout moved lower can go under it: tap the wallpaper to hide it. */}
          <View style={[styles.panel, { bottom: insets.bottom + 8 }]}>
            <ThemeSwitcher
              catalog={catalog}
              theme={theme}
              onChange={onThemeChange}
              layout={layout}
              onLayoutChange={onLayoutChange}
              textureSamples={textureSamples}
              disabled={applying}
              dense
              bleed={PANEL_PADDING}
              fadeColor={PANEL_COLOR}
            />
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
          preview={preview}
          lightWallpaper={familyOf(catalog, theme) === 'light'}
        />
      )}
    </Modal>
  );
}

const PANEL_COLOR = 'rgba(12,12,12,0.86)';
const PANEL_PADDING = 12;

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: colors.background,
  },
  topRow: {
    position: 'absolute',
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
  spinner: {
    position: 'absolute',
    alignSelf: 'center',
  },
  panel: {
    position: 'absolute',
    left: 12,
    right: 12,
    backgroundColor: PANEL_COLOR,
    borderRadius: 20,
    paddingVertical: 8,
    paddingHorizontal: PANEL_PADDING,
    overflow: 'hidden',
  },
});
