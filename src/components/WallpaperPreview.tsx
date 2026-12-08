import { ActivityIndicator, Image, Pressable, StyleSheet, Text, View } from 'react-native';

import type { RenderedImage } from '../../modules/wallpaper-engine';
import { useAccent } from '../theme/accent';
import { colors } from '../theme/colors';
import { ExpandIcon } from './Icons';

type Props = {
  preview: RenderedImage | null;
  error: string | null;
  height: number;
  /** Opens the full-screen preview. */
  onExpand: () => void;
};

/** The real native render, scaled to fit, inside a phone-shaped frame. Tap it to see it full screen. */
export function WallpaperPreview({ preview, error, height, onExpand }: Props) {
  const accent = useAccent();
  const aspectRatio = preview ? preview.width / preview.height : 9 / 20;

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel="Preview of today's wallpaper"
      accessibilityHint="Opens it full screen"
      disabled={!preview}
      onPress={onExpand}
      style={[styles.frame, { height, aspectRatio }]}
    >
      {preview ? (
        <>
          <Image source={{ uri: preview.uri }} style={styles.image} resizeMode="contain" />
          <View style={styles.expandBadge}>
            <ExpandIcon size={14} />
          </View>
        </>
      ) : error ? (
        <Text style={styles.error}>{error}</Text>
      ) : (
        <ActivityIndicator color={accent} />
      )}
    </Pressable>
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
  expandBadge: {
    position: 'absolute',
    right: 10,
    bottom: 10,
    width: 30,
    height: 30,
    borderRadius: 15,
    backgroundColor: 'rgba(0,0,0,0.55)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  error: {
    color: colors.textMuted,
    padding: 16,
    textAlign: 'center',
  },
});
