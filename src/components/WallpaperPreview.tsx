import { ActivityIndicator, Image, StyleSheet, Text, View } from 'react-native';

import type { RenderedImage } from '../../modules/wallpaper-engine';
import { colors } from '../theme/colors';

type Props = {
  preview: RenderedImage | null;
  error: string | null;
  height: number;
};

/** The real native render, scaled to fit, inside a phone-shaped frame. */
export function WallpaperPreview({ preview, error, height }: Props) {
  const aspectRatio = preview ? preview.width / preview.height : 9 / 20;

  return (
    <View style={[styles.frame, { height, aspectRatio }]}>
      {preview ? (
        <Image
          source={{ uri: preview.uri }}
          style={styles.image}
          resizeMode="contain"
          accessibilityLabel="Preview of today's wallpaper"
        />
      ) : error ? (
        <Text style={styles.error}>{error}</Text>
      ) : (
        <ActivityIndicator color={colors.accent} />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  frame: {
    borderRadius: 24,
    borderWidth: 1,
    borderColor: colors.dotFuture,
    overflow: 'hidden',
    alignItems: 'center',
    justifyContent: 'center',
  },
  image: {
    width: '100%',
    height: '100%',
  },
  error: {
    color: colors.textMuted,
    padding: 16,
    textAlign: 'center',
  },
});
