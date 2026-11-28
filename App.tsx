import { StatusBar } from 'expo-status-bar';
import { useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator,
  AppState,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
  useWindowDimensions,
} from 'react-native';

import {
  type AutoUpdateStatus,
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
  setAutoUpdate,
  setWallpaper,
} from './modules/wallpaper-engine';
import { AutoUpdateCard } from './src/components/AutoUpdateCard';
import { DevTools } from './src/components/DevTools';
import { FullScreenPreview } from './src/components/FullScreenPreview';
import { type SegmentOption, SegmentedControl } from './src/components/SegmentedControl';
import { ThemePicker } from './src/components/ThemePicker';
import { WallpaperPreview } from './src/components/WallpaperPreview';
import { colors } from './src/theme/colors';

const DESIGN_OPTIONS: SegmentOption<WallpaperDesign>[] = [
  { value: 'year', label: 'Year' },
  { value: 'months', label: 'Months' },
];

const TARGET_OPTIONS: SegmentOption<WallpaperTarget>[] = [
  { value: 'lock', label: 'Lock screen' },
  { value: 'home', label: 'Home screen' },
  { value: 'both', label: 'Both' },
];

const TARGET_NAMES: Record<WallpaperTarget, string> = {
  lock: 'lock screen',
  home: 'home screen',
  both: 'lock and home screens',
};

type Status = { kind: 'success' | 'error'; message: string } | null;

export default function App() {
  const window = useWindowDimensions();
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
  const [applying, setApplying] = useState(false);
  const [rendering, setRendering] = useState(false);
  const [fullScreen, setFullScreen] = useState(false);
  const [status, setStatus] = useState<Status>(null);
  const [autoUpdate, setAutoUpdateStatus] = useState<AutoUpdateStatus>(getAutoUpdateStatus);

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

  // Re-render the preview whenever the design or theme changes; ignore results from an older choice.
  useEffect(() => {
    let current = true;
    setPreviewError(null);
    setRendering(true);
    renderPreview({ design, ...theme })
      .then((image) => current && setPreview(image))
      .catch((e: unknown) => current && setPreviewError(String(e)))
      .finally(() => current && setRendering(false));
    return () => {
      current = false;
    };
  }, [design, theme]);

  async function apply() {
    setApplying(true);
    setStatus(null);
    try {
      await setWallpaper({ target, design, ...theme });
      setStatus({ kind: 'success', message: `Wallpaper set on your ${TARGET_NAMES[target]}` });
    } catch (e) {
      setStatus({ kind: 'error', message: e instanceof Error ? e.message : String(e) });
    } finally {
      setApplying(false);
      refreshAutoUpdate();
    }
  }

  async function toggleAutoUpdate(enabled: boolean) {
    setAutoUpdateStatus(await setAutoUpdate(enabled));
  }

  return (
    <View style={styles.screen}>
      {/* The preview stays pinned while the controls scroll, so every change is visible. */}
      <View style={styles.header}>
        <Text style={styles.title}>Commit</Text>
        <WallpaperPreview
          preview={preview}
          error={previewError}
          height={window.height * 0.36}
          onExpand={() => setFullScreen(true)}
        />
      </View>

      <ScrollView contentContainerStyle={styles.container}>
        <SegmentedControl
          accessibilityLabel="Design"
          options={DESIGN_OPTIONS}
          value={design}
          onChange={setDesign}
          disabled={applying}
        />

        <ThemePicker catalog={catalog} value={theme} onChange={setTheme} disabled={applying} />

        <SegmentedControl
          accessibilityLabel="Where to set the wallpaper"
          options={TARGET_OPTIONS}
          value={target}
          onChange={setTarget}
          disabled={applying}
        />

        <Pressable
          accessibilityRole="button"
          disabled={applying}
          onPress={apply}
          style={({ pressed }) => [styles.button, (pressed || applying) && styles.buttonPressed]}
        >
          {applying ? (
            <ActivityIndicator color={colors.textPrimary} />
          ) : (
            <Text style={styles.buttonText}>Set wallpaper</Text>
          )}
        </Pressable>

        <Text
          style={[styles.status, status?.kind === 'error' ? styles.statusError : styles.statusOk]}
        >
          {status?.message ?? ' '}
        </Text>

        <AutoUpdateCard
          status={autoUpdate}
          onToggle={toggleAutoUpdate}
          onAllowExactAlarms={openExactAlarmSettings}
        />

        {__DEV__ && (
          <DevTools
            design={design}
            theme={theme}
            log={autoUpdate.log}
            lastCheck={autoUpdate.lastCheck}
            onChanged={refreshAutoUpdate}
          />
        )}
      </ScrollView>
      <FullScreenPreview
        visible={fullScreen}
        preview={preview}
        rendering={rendering}
        catalog={catalog}
        theme={theme}
        onThemeChange={setTheme}
        onSetWallpaper={apply}
        applying={applying}
        statusMessage={status?.message ?? null}
        onClose={() => setFullScreen(false)}
      />

      <StatusBar style="light" />
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: colors.background,
  },
  header: {
    alignItems: 'center',
    gap: 10,
    paddingTop: 44,
    paddingBottom: 12,
    borderBottomWidth: 1,
    borderBottomColor: colors.surface,
  },
  container: {
    alignItems: 'center',
    gap: 18,
    paddingTop: 18,
    // Room to scroll past the navigation bar; proper safe-area insets come in v0.7.0.
    paddingBottom: 120,
  },
  title: {
    color: colors.accent,
    fontSize: 28,
    fontWeight: '700',
  },
  button: {
    backgroundColor: colors.accent,
    borderRadius: 14,
    minWidth: 220,
    paddingVertical: 14,
    alignItems: 'center',
  },
  buttonPressed: {
    opacity: 0.7,
  },
  buttonText: {
    color: colors.textPrimary,
    fontSize: 16,
    fontWeight: '700',
  },
  status: {
    fontSize: 13,
  },
  statusOk: {
    color: colors.success,
  },
  statusError: {
    color: colors.accent,
  },
});
