import { StatusBar } from 'expo-status-bar';
import { useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator,
  AppState,
  Pressable,
  StyleSheet,
  Text,
  View,
  useWindowDimensions,
} from 'react-native';
import { useInsets } from './src/insets';

import {
  type AutoUpdateStatus,
  type LayoutChoice,
  type RenderedImage,
  type ThemeChoice,
  type WallpaperDesign,
  type WallpaperTarget,
  ensureUpToDate,
  getAutoUpdateStatus,
  getSettings,
  getThemeCatalog,
  openExactAlarmSettings,
  renderPreview,
  renderTextureSamples,
  setAutoUpdate,
  setOnboardingDone,
  setWallpaper,
} from './modules/wallpaper-engine';
import { AutoUpdateCard } from './src/components/AutoUpdateCard';
import { DevTools } from './src/components/DevTools';
import { FullScreenPreview } from './src/components/FullScreenPreview';
import { Onboarding } from './src/components/Onboarding';
import { SegmentedControl } from './src/components/SegmentedControl';
import { SetWallpaperDialog } from './src/components/SetWallpaperDialog';
import { SettingsSheet } from './src/components/SettingsSheet';
import { familyOf } from './src/components/ThemeOptions';
import { ThemeSwitcher } from './src/components/ThemeSwitcher';
import { WallpaperPreview } from './src/components/WallpaperPreview';
import { GearIcon } from './src/components/Icons';
import { Wordmark } from './src/components/Wordmark';
import { DESIGN_OPTIONS } from './src/options';
import { AccentContext, withAlpha } from './src/theme/accent';
import { colors } from './src/theme/colors';

/**
 * Wait this long after the last change before rendering, so tapping a stepper several times in a row
 * renders once instead of queuing overlapping full-screen renders.
 */
const RENDER_DELAY_MS = 120;

export default function App() {
  return <Editor />;
}

/**
 * The editor: a big preview, Year | Months, one Background / Texture / Color / Layout switcher and the Set
 * wallpaper button, all on one screen. Rarely changed settings live behind ⚙.
 */
function Editor() {
  const window = useWindowDimensions();
  const insets = useInsets();
  const [preview, setPreview] = useState<RenderedImage | null>(null);
  const [previewError, setPreviewError] = useState<string | null>(null);
  const [saved] = useState(getSettings);
  const [design, setDesign] = useState<WallpaperDesign>(saved.design);
  const [target, setTarget] = useState<WallpaperTarget>(saved.target);
  const [catalog] = useState(getThemeCatalog);
  const [theme, setTheme] = useState<ThemeChoice>({
    background: saved.background,
    texture: saved.texture,
    accent: saved.accent,
  });
  const [layout, setLayout] = useState<LayoutChoice>({
    size: saved.size,
    offset: saved.offset,
    footer: saved.footer,
  });
  const [textureSamples, setTextureSamples] = useState<Record<string, string>>({});
  const [applying, setApplying] = useState(false);
  const [rendering, setRendering] = useState(false);
  const [fullScreen, setFullScreen] = useState(false);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  // The first-run intro, until it's finished or skipped; Settings can bring it back.
  const [onboarding, setOnboarding] = useState(!saved.onboardingDone);
  const [error, setError] = useState<string | null>(null);
  // The preview fills whatever height is left after the controls, measured on layout.
  const [previewHeight, setPreviewHeight] = useState(0);
  const [autoUpdate, setAutoUpdateStatus] = useState<AutoUpdateStatus>(getAutoUpdateStatus);

  // The app's highlights follow the chosen accent, in its shade for dark backgrounds.
  const accent = catalog.accents.find((a) => a.id === theme.accent)?.onDark ?? colors.accent;

  const refreshAutoUpdate = useCallback(() => setAutoUpdateStatus(getAutoUpdateStatus()), []);

  // On open: catch up a stale wallpaper and re-arm the midnight alarm (e.g. after a force stop).
  // Refresh the status when returning to the app, e.g. from the "Alarms & reminders" setting.
  useEffect(() => {
    ensureUpToDate()
      .catch(() => undefined)
      .finally(refreshAutoUpdate);
    const subscription = AppState.addEventListener('change', (state) => {
      if (state === 'active') refreshAutoUpdate();
    });
    return () => subscription.remove();
  }, [refreshAutoUpdate]);

  // Re-render the preview whenever the design, theme or layout changes; ignore results from an older choice.
  useEffect(() => {
    let current = true;
    setPreviewError(null);
    setRendering(true);
    const timer = setTimeout(() => {
      renderPreview({ design, ...theme, ...layout })
        .then((image) => current && setPreview(image))
        .catch((e: unknown) => current && setPreviewError(String(e)))
        .finally(() => current && setRendering(false));
    }, RENDER_DELAY_MS);
    return () => {
      current = false;
      clearTimeout(timer);
    };
  }, [design, theme, layout]);

  // Texture tiles show the chosen background.
  useEffect(() => {
    let current = true;
    renderTextureSamples(theme.background)
      .then((samples) => current && setTextureSamples(samples))
      .catch(() => undefined);
    return () => {
      current = false;
    };
  }, [theme.background]);

  /** Sets the wallpaper; resolves true on success. */
  async function apply(): Promise<boolean> {
    setApplying(true);
    setError(null);
    try {
      await setWallpaper({ target, design, ...theme, ...layout });
      return true;
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
      return false;
    } finally {
      setApplying(false);
      refreshAutoUpdate();
    }
  }

  function finishOnboarding() {
    setOnboardingDone(true);
    setOnboarding(false);
  }

  function showOnboardingAgain() {
    setSettingsOpen(false);
    setOnboarding(true);
  }

  async function toggleAutoUpdate(enabled: boolean) {
    setAutoUpdateStatus(await setAutoUpdate(enabled));
  }

  return (
    <AccentContext.Provider value={accent}>
      <View
        style={[styles.screen, { paddingTop: insets.top + 8, paddingBottom: insets.bottom + 16 }]}
      >
        <View style={styles.header}>
          <View style={styles.headerSide} />
          <Wordmark />
          <View style={styles.headerSide}>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Settings"
              onPress={() => setSettingsOpen(true)}
              style={({ pressed }) => [styles.iconButton, pressed && styles.buttonPressed]}
              hitSlop={8}
            >
              <GearIcon size={18} color={colors.textMuted} holeColor={colors.surface} />
            </Pressable>
          </View>
        </View>

        <View
          style={styles.previewArea}
          onLayout={(e) => setPreviewHeight(Math.floor(e.nativeEvent.layout.height))}
        >
          {previewHeight > 0 && (
            <WallpaperPreview
              preview={preview}
              error={previewError}
              height={previewHeight}
              onExpand={() => setFullScreen(true)}
            />
          )}
          {rendering && <ActivityIndicator style={styles.spinner} color={colors.textPrimary} />}
        </View>

        <View style={styles.centered}>
          <SegmentedControl
            accessibilityLabel="Design"
            options={DESIGN_OPTIONS}
            value={design}
            onChange={setDesign}
            disabled={applying}
          />
        </View>

        <View style={styles.switcher}>
          <ThemeSwitcher
            catalog={catalog}
            theme={theme}
            onChange={setTheme}
            layout={layout}
            onLayoutChange={setLayout}
            textureSamples={textureSamples}
            disabled={applying}
            bleed={SCREEN_PADDING}
          />
        </View>

        {/* A tinted button rather than a solid slab, so the preview stays the brightest thing on screen. */}
        <Pressable
          accessibilityRole="button"
          disabled={applying}
          onPress={() => setDialogOpen(true)}
          style={({ pressed }) => [
            styles.button,
            {
              backgroundColor: withAlpha(accent, pressed ? 0.26 : 0.15),
              borderColor: withAlpha(accent, 0.35),
            },
            applying && styles.buttonDisabled,
          ]}
        >
          <Text style={[styles.buttonText, { color: accent }]}>Set wallpaper</Text>
        </Pressable>

        {dialogOpen && (
          <SetWallpaperDialog
            target={target}
            onTargetChange={setTarget}
            onConfirm={apply}
            errorMessage={error}
            onDismiss={() => setDialogOpen(false)}
            preview={preview}
            lightWallpaper={familyOf(catalog, theme) === 'light'}
          />
        )}

        <SettingsSheet visible={settingsOpen} onClose={() => setSettingsOpen(false)}>
          <AutoUpdateCard
            status={autoUpdate}
            onToggle={toggleAutoUpdate}
            onAllowExactAlarms={openExactAlarmSettings}
          />
          <Pressable
            accessibilityRole="button"
            onPress={showOnboardingAgain}
            style={({ pressed }) => [styles.settingsRow, pressed && styles.buttonPressed]}
          >
            <Text style={styles.settingsRowText}>Show the intro again</Text>
          </Pressable>
          {__DEV__ && (
            <DevTools
              design={design}
              theme={theme}
              layout={layout}
              log={autoUpdate.log}
              lastCheck={autoUpdate.lastCheck}
              onChanged={refreshAutoUpdate}
            />
          )}
        </SettingsSheet>

        <FullScreenPreview
          visible={fullScreen}
          preview={preview}
          rendering={rendering}
          catalog={catalog}
          theme={theme}
          onThemeChange={setTheme}
          layout={layout}
          onLayoutChange={setLayout}
          textureSamples={textureSamples}
          design={design}
          onDesignChange={setDesign}
          target={target}
          onTargetChange={setTarget}
          onSetWallpaper={apply}
          applying={applying}
          errorMessage={error}
          onClose={() => setFullScreen(false)}
        />

        {onboarding && (
          <Onboarding
            catalog={catalog}
            exactAlarmsAllowed={autoUpdate.exactAlarmsAllowed}
            onAllowExactAlarms={openExactAlarmSettings}
            onDone={finishOnboarding}
          />
        )}

        <StatusBar style="light" />
      </View>
    </AccentContext.Provider>
  );
}

/** Space between the screen edge and the editor's content. */
const SCREEN_PADDING = 16;

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: colors.background,
    paddingHorizontal: SCREEN_PADDING,
    gap: 16,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    height: 48,
  },
  headerSide: {
    width: 44,
    alignItems: 'flex-end',
  },
  iconButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.hairline,
    alignItems: 'center',
    justifyContent: 'center',
  },
  previewArea: {
    flex: 1,
    alignItems: 'center',
  },
  spinner: {
    position: 'absolute',
    top: 12,
  },
  centered: {
    alignItems: 'center',
  },
  switcher: {
    alignSelf: 'stretch',
  },
  button: {
    borderRadius: 16,
    borderWidth: 1,
    height: 52,
    alignItems: 'center',
    justifyContent: 'center',
  },
  buttonDisabled: {
    opacity: 0.5,
  },
  buttonPressed: {
    opacity: 0.7,
  },
  buttonText: {
    fontSize: 16,
    fontWeight: '700',
    letterSpacing: 0.2,
  },
  settingsRow: {
    backgroundColor: colors.surface,
    borderRadius: 14,
    paddingHorizontal: 16,
    paddingVertical: 14,
    width: 320,
  },
  settingsRowText: {
    color: colors.textPrimary,
    fontSize: 15,
    fontWeight: '600',
  },
});
