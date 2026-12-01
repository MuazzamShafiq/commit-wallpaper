import { type ComponentRef, useEffect, useRef, useState } from 'react';
import { Image, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import type { LayoutChoice, ThemeCatalog, ThemeChoice } from '../../modules/wallpaper-engine';
import { colors } from '../theme/colors';
import { LayoutControls } from './LayoutControls';
import { familyOf } from './ThemeOptions';

export type ThemeTab = 'background' | 'texture' | 'accent' | 'layout';

type OptionTab = Exclude<ThemeTab, 'layout'>;

const TABS: { value: ThemeTab; label: string }[] = [
  { value: 'background', label: 'Background' },
  { value: 'texture', label: 'Texture' },
  { value: 'accent', label: 'Color' },
  { value: 'layout', label: 'Layout' },
];

/** Width of one option (visual + label). Colors are narrower so all eight fit on one row. */
const ITEM_WIDTH: Record<OptionTab, number> = { background: 56, texture: 60, accent: 41 };

type Option = { id: string; label: string; color?: string; image?: string; backdrop?: string };

type Props = {
  catalog: ThemeCatalog;
  theme: ThemeChoice;
  onChange: (theme: ThemeChoice) => void;
  layout: LayoutChoice;
  onLayoutChange: (layout: LayoutChoice) => void;
  /** Sample tiles of each texture on the current background (texture id → file URI). */
  textureSamples: Record<string, string>;
  disabled?: boolean;
  /** Tighter spacing, for the full-screen panel that must stay below the wallpaper's footer. */
  dense?: boolean;
  /** The tab shown first. Defaults to Background. */
  initialTab?: ThemeTab;
};

/**
 * The look switcher used on the main screen and in the full-screen preview: Background / Texture /
 * Color / Layout tabs over ONE row of controls. For the theme tabs, a row of labelled options with no
 * wrapping: if the options fit they're spread evenly, otherwise the row scrolls (and starts at the
 * selected option). The Layout tab holds the size and position steppers.
 */
export function ThemeSwitcher({
  catalog,
  theme,
  onChange,
  layout,
  onLayoutChange,
  textureSamples,
  disabled,
  dense,
  initialTab = 'background',
}: Props) {
  const [tab, setTab] = useState<ThemeTab>(initialTab);
  const [rowWidth, setRowWidth] = useState(0);
  const scroll = useRef<ComponentRef<typeof ScrollView>>(null);
  const family = familyOf(catalog, theme);
  const backdrop = catalog.backgrounds.find((b) => b.id === theme.background)?.color;

  // The Layout tab has no option row; keep the option logic on the last theme tab it showed.
  const optionTab: OptionTab = tab === 'layout' ? 'accent' : tab;

  const options: Option[] =
    optionTab === 'background'
      ? catalog.backgrounds.map((b) => ({ id: b.id, label: b.label, color: b.color }))
      : optionTab === 'texture'
        ? catalog.textures.map((t) => ({ id: t.id, label: t.label, image: textureSamples[t.id] }))
        : catalog.accents.map((a) => ({
            id: a.id,
            label: a.label,
            // The shade that will actually be drawn on the chosen background.
            color: family === 'dark' ? a.onDark : a.onLight,
            backdrop,
          }));
  const selectedId =
    optionTab === 'background'
      ? theme.background
      : optionTab === 'texture'
        ? theme.texture
        : theme.accent;
  const select = (id: string) =>
    onChange({
      ...theme,
      ...(optionTab === 'background'
        ? { background: id }
        : optionTab === 'texture'
          ? { texture: id }
          : { accent: id }),
    });

  const itemWidth = ITEM_WIDTH[optionTab];
  const fits = rowWidth > 0 && options.length * itemWidth <= rowWidth;
  const gap = fits
    ? Math.min(20, (rowWidth - options.length * itemWidth) / Math.max(1, options.length - 1))
    : 4;

  // Bring the selected option into view when the tab changes.
  const selectedIndex = options.findIndex((o) => o.id === selectedId);
  useEffect(() => {
    if (tab === 'layout' || fits || rowWidth === 0) return;
    const x = selectedIndex * (itemWidth + gap) - rowWidth / 2 + itemWidth / 2;
    scroll.current?.scrollTo({ x: Math.max(0, x), animated: false });
  }, [tab, rowWidth]); // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <View style={[styles.container, dense && styles.containerDense]}>
      <View style={styles.tabs} accessibilityRole="tablist">
        {TABS.map((t) => {
          const selected = t.value === tab;
          return (
            <Pressable
              key={t.value}
              accessibilityRole="tab"
              accessibilityState={{ selected }}
              onPress={() => setTab(t.value)}
              style={[styles.tab, dense && styles.tabDense, selected && styles.tabSelected]}
            >
              <Text numberOfLines={1} style={[styles.tabText, selected && styles.tabTextSelected]}>
                {t.label}
              </Text>
            </Pressable>
          );
        })}
      </View>

      {tab === 'layout' ? (
        <View style={[styles.row, dense && styles.rowDense]}>
          <LayoutControls
            layout={layout}
            limits={catalog.layout}
            onChange={onLayoutChange}
            disabled={disabled}
          />
        </View>
      ) : (
        <ScrollView
          ref={scroll}
          horizontal
          showsHorizontalScrollIndicator={false}
          onLayout={(e) => setRowWidth(e.nativeEvent.layout.width)}
          style={[styles.row, dense && styles.rowDense]}
          contentContainerStyle={[styles.rowContent, { gap }, fits && styles.rowContentFits]}
          accessibilityRole="radiogroup"
        >
          {options.map((o) => (
            <OptionItem
              key={o.id}
              option={o}
              width={itemWidth}
              square={optionTab === 'texture'}
              selected={o.id === selectedId}
              disabled={disabled}
              onPress={() => select(o.id)}
            />
          ))}
        </ScrollView>
      )}
    </View>
  );
}

type OptionItemProps = {
  option: Option;
  width: number;
  /** Texture tiles are rounded squares; colors are circles. */
  square: boolean;
  selected: boolean;
  disabled?: boolean;
  onPress: () => void;
};

function OptionItem({ option, width, square, selected, disabled, onPress }: OptionItemProps) {
  const shape = square ? styles.tile : styles.circle;
  return (
    <Pressable
      accessibilityRole="radio"
      accessibilityLabel={option.label}
      accessibilityState={{ selected, disabled }}
      disabled={disabled}
      onPress={onPress}
      style={[styles.item, { width }]}
    >
      <View
        style={[
          styles.ring,
          square ? styles.ringSquare : styles.ringCircle,
          selected && styles.ringSelected,
        ]}
      >
        <View
          style={[
            shape,
            styles.backdrop,
            option.backdrop ? { backgroundColor: option.backdrop } : null,
          ]}
        >
          {option.image ? (
            <Image source={{ uri: option.image }} style={[shape, styles.visual]} />
          ) : (
            <View style={[shape, styles.visual, { backgroundColor: option.color }]} />
          )}
        </View>
      </View>
      <Text numberOfLines={1} style={[styles.label, selected && styles.labelSelected]}>
        {option.label}
      </Text>
    </Pressable>
  );
}

const SIZE = 32;

const styles = StyleSheet.create({
  container: {
    gap: 12,
  },
  containerDense: {
    gap: 6,
  },
  tabs: {
    flexDirection: 'row',
    gap: 6,
  },
  tab: {
    flex: 1,
    paddingVertical: 7,
    paddingHorizontal: 2,
    borderRadius: 10,
    alignItems: 'center',
  },
  tabDense: {
    paddingVertical: 5,
  },
  tabSelected: {
    backgroundColor: colors.dotFuture,
  },
  tabText: {
    color: colors.textMuted,
    fontSize: 14,
    fontWeight: '600',
  },
  tabTextSelected: {
    color: colors.textPrimary,
  },
  // Fixed height, so the switcher keeps its size on every tab.
  row: {
    height: 66,
    flexGrow: 0,
  },
  rowDense: {
    height: 62,
  },
  rowContent: {
    alignItems: 'flex-start',
  },
  rowContentFits: {
    flexGrow: 1,
    justifyContent: 'center',
  },
  item: {
    alignItems: 'center',
    gap: 4,
  },
  ring: {
    padding: 2,
    borderWidth: 2,
    borderColor: 'transparent',
  },
  ringCircle: {
    borderRadius: SIZE,
  },
  ringSquare: {
    borderRadius: 12,
  },
  ringSelected: {
    borderColor: colors.textPrimary,
  },
  backdrop: {
    overflow: 'hidden',
  },
  circle: {
    width: SIZE,
    height: SIZE,
    borderRadius: SIZE / 2,
  },
  tile: {
    width: SIZE,
    height: SIZE,
    borderRadius: 8,
  },
  // A faint ring keeps dark swatches visible on a black screen.
  visual: {
    borderWidth: 1,
    borderColor: '#4A4A4A',
  },
  label: {
    color: colors.textMuted,
    fontSize: 11,
  },
  labelSelected: {
    color: colors.textPrimary,
    fontWeight: '600',
  },
});
