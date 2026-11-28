import { StyleSheet, Text, View } from 'react-native';

import type { ThemeCatalog, ThemeChoice } from '../../modules/wallpaper-engine';
import { colors } from '../theme/colors';
import { Chip, Swatch, familyOf } from './ThemeOptions';

type Props = {
  catalog: ThemeCatalog;
  value: ThemeChoice;
  onChange: (value: ThemeChoice) => void;
  disabled?: boolean;
};

/**
 * Mix-and-match theme: background (dark or light), texture, and accent for today's dot and the footer.
 * Spacing follows a 4/8 dp grid and the proximity principle: 12 dp inside a category, 32 dp between
 * categories, so each group reads as one unit without dividers.
 */
export function ThemePicker({ catalog, value, onChange, disabled }: Props) {
  const background = catalog.backgrounds.find((b) => b.id === value.background);
  const family = familyOf(catalog, value);
  const set = (patch: Partial<ThemeChoice>) => onChange({ ...value, ...patch });

  return (
    <View style={styles.container}>
      <View style={styles.section}>
        <Text style={styles.heading}>Background</Text>
        {(['dark', 'light'] as const).map((group) => (
          <View key={group} style={styles.subsection}>
            <Text style={styles.subheading}>{group === 'dark' ? 'Dark' : 'Light'}</Text>
            <View style={styles.row} accessibilityRole="radiogroup">
              {catalog.backgrounds
                .filter((b) => b.family === group)
                .map((b) => (
                  <Swatch
                    key={b.id}
                    label={b.label}
                    color={b.color}
                    selected={b.id === value.background}
                    disabled={disabled}
                    onPress={() => set({ background: b.id })}
                  />
                ))}
            </View>
          </View>
        ))}
      </View>

      <View style={styles.section}>
        <Text style={styles.heading}>Texture</Text>
        <View style={styles.row} accessibilityRole="radiogroup">
          {catalog.textures.map((t) => (
            <Chip
              key={t.id}
              label={t.label}
              selected={t.id === value.texture}
              disabled={disabled}
              onPress={() => set({ texture: t.id })}
            />
          ))}
        </View>
      </View>

      <View style={styles.section}>
        <Text style={styles.heading}>Today&apos;s color</Text>
        <View style={styles.row} accessibilityRole="radiogroup">
          {catalog.accents.map((a) => (
            <Swatch
              key={a.id}
              label={a.label}
              // Show the shade that will actually be drawn on the chosen background.
              color={family === 'dark' ? a.onDark : a.onLight}
              backdrop={background?.color}
              selected={a.id === value.accent}
              disabled={disabled}
              onPress={() => set({ accent: a.id })}
            />
          ))}
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    width: 320,
    gap: 32, // between categories
  },
  section: {
    gap: 12, // inside a category
    alignItems: 'center',
  },
  subsection: {
    gap: 8,
    alignItems: 'center',
  },
  heading: {
    color: colors.textMuted,
    fontSize: 12,
    fontWeight: '700',
    textTransform: 'uppercase',
    letterSpacing: 1.2,
  },
  subheading: {
    color: colors.textMuted,
    fontSize: 12,
    opacity: 0.75,
  },
  // Centered, including a wrapped last line (e.g. "Carbon" on its own).
  row: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    gap: 10,
  },
});
