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
  type WallpaperTarget,
  getSettings,
  renderPreview,
  setWallpaper,
} from './modules/wallpaper-engine';
import { DevTools } from './src/components/DevTools';
import { TargetPicker } from './src/components/TargetPicker';
import { WallpaperPreview } from './src/components/WallpaperPreview';
import { colors } from './src/theme/colors';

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
  const [target, setTarget] = useState<WallpaperTarget>(() => getSettings().target);
  const [applying, setApplying] = useState(false);
  const [status, setStatus] = useState<Status>(null);

  useEffect(() => {
    renderPreview()
      .then(setPreview)
      .catch((e: unknown) => setPreviewError(String(e)));
  }, []);

  async function apply() {
    setApplying(true);
    setStatus(null);
    try {
      await setWallpaper(target);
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

      <WallpaperPreview preview={preview} error={previewError} height={window.height * 0.52} />

      <TargetPicker value={target} onChange={setTarget} disabled={applying} />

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

      {__DEV__ && <DevTools />}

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
    gap: 18,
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
