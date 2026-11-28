import { StatusBar } from 'expo-status-bar';
import { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Pressable,
  StyleSheet,
  Text,
  View,
  useWindowDimensions,
} from 'react-native';

import {
  type RenderedImage,
  type WallpaperDesign,
  type WallpaperTarget,
  getSettings,
  renderPreview,
  setWallpaper,
} from './modules/wallpaper-engine';
import { DevTools } from './src/components/DevTools';
import { type SegmentOption, SegmentedControl } from './src/components/SegmentedControl';
import { WallpaperPreview } from './src/components/WallpaperPreview';
import { colors } from './src/theme/colors';

const DESIGN_OPTIONS: SegmentOption<WallpaperDesign>[] = [
  { value: 'dots', label: 'Dots' },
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
  const [applying, setApplying] = useState(false);
  const [status, setStatus] = useState<Status>(null);

  // Re-render the preview whenever the design changes; ignore results from an older choice.
  useEffect(() => {
    let current = true;
    setPreviewError(null);
    renderPreview({ design })
      .then((image) => current && setPreview(image))
      .catch((e: unknown) => current && setPreviewError(String(e)));
    return () => {
      current = false;
    };
  }, [design]);

  async function apply() {
    setApplying(true);
    setStatus(null);
    try {
      await setWallpaper(target, design);
      setStatus({ kind: 'success', message: `Wallpaper set on your ${TARGET_NAMES[target]}` });
    } catch (e) {
      setStatus({ kind: 'error', message: e instanceof Error ? e.message : String(e) });
    } finally {
      setApplying(false);
    }
  }

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Commit</Text>

      <WallpaperPreview preview={preview} error={previewError} height={window.height * 0.46} />

      <SegmentedControl
        accessibilityLabel="Design"
        options={DESIGN_OPTIONS}
        value={design}
        onChange={setDesign}
        disabled={applying}
      />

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

      {__DEV__ && <DevTools design={design} />}

      <StatusBar style="light" />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 14,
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
