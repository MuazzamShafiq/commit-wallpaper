import { StatusBar } from 'expo-status-bar';
import { useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Image,
  Pressable,
  StyleSheet,
  Text,
  View,
  useWindowDimensions,
} from 'react-native';

import { type RenderedImage, renderPreview, renderYear } from './modules/wallpaper-engine';
import { colors } from './src/theme/colors';

export default function App() {
  const [preview, setPreview] = useState<RenderedImage | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [devStatus, setDevStatus] = useState<string | null>(null);
  const window = useWindowDimensions();

  useEffect(() => {
    renderPreview()
      .then(setPreview)
      .catch((e: unknown) => setError(String(e)));
  }, []);

  const renderAllDays = useCallback(async (year: number) => {
    setDevStatus(`Rendering ${year}…`);
    try {
      const result = await renderYear(year);
      setDevStatus(`Rendered ${result.count} days of ${year}`);
    } catch (e) {
      setDevStatus(`Failed: ${String(e)}`);
    }
  }, []);

  // Fit the preview inside ~65% of the window height, keeping the screen's aspect ratio.
  const previewHeight = window.height * 0.65;
  const previewWidth = preview ? (previewHeight * preview.width) / preview.height : 0;

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Commit</Text>

      <View style={[styles.frame, { height: previewHeight, width: previewWidth || undefined }]}>
        {preview ? (
          <Image source={{ uri: preview.uri }} style={styles.preview} resizeMode="contain" />
        ) : error ? (
          <Text style={styles.error}>{error}</Text>
        ) : (
          <ActivityIndicator color={colors.accent} />
        )}
      </View>

      {__DEV__ && (
        <View style={styles.devTools}>
          <Text style={styles.devLabel}>Dev: render every day for QA</Text>
          <View style={styles.devRow}>
            {[new Date().getFullYear(), 2028].map((year) => (
              <Pressable key={year} style={styles.devButton} onPress={() => renderAllDays(year)}>
                <Text style={styles.devButtonText}>{year}</Text>
              </Pressable>
            ))}
          </View>
          {devStatus && <Text style={styles.devLabel}>{devStatus}</Text>}
        </View>
      )}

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
    gap: 20,
  },
  title: {
    color: colors.accent,
    fontSize: 28,
    fontWeight: '700',
  },
  frame: {
    aspectRatio: 9 / 20,
    borderRadius: 24,
    borderWidth: 1,
    borderColor: colors.dotFuture,
    overflow: 'hidden',
    alignItems: 'center',
    justifyContent: 'center',
  },
  preview: {
    width: '100%',
    height: '100%',
  },
  error: {
    color: colors.textMuted,
    padding: 16,
    textAlign: 'center',
  },
  devTools: {
    alignItems: 'center',
    gap: 8,
  },
  devRow: {
    flexDirection: 'row',
    gap: 12,
  },
  devLabel: {
    color: colors.textMuted,
    fontSize: 12,
  },
  devButton: {
    borderColor: colors.dotFuture,
    borderWidth: 1,
    borderRadius: 8,
    paddingHorizontal: 16,
    paddingVertical: 8,
  },
  devButtonText: {
    color: colors.textPrimary,
  },
});
