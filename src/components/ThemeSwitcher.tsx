import { type ComponentRef, useEffect, useRef, useState } from 'react';
import { Image, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import type { LayoutChoice, ThemeCatalog, ThemeChoice } from '../../modules/wallpaper-engine';
import { useAccent, withAlpha } from '../theme/accent';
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

/** Smallest and largest space between options when the row has to scroll. */
const MIN_GAP = 6;
const MAX_GAP = 24;
/** Width of the soft fade at a row edge that has more options beyond it. */
const FADE_WIDTH = 28;

/**
 * Space between options. If they all fit, they're spread evenly. If not, the gap is chosen so the
 * option at the right edge is cut exactly in half: a clear sign that the row scrolls, instead of a
 * label clipped at a random spot.
 */
function rowSpacing(count: number, itemWidth: number, rowWidth: number, inset: number) {
  const inner = rowWidth - 2 * inset;
  if (count * itemWidth <= inner) {
    return { fits: true, gap: Math.min(20, (inner - count * itemWidth) / Math.max(1, count - 1)) };
  }
  // Option k's center sits on the right edge: inset + k * (itemWidth + gap) + itemWidth / 2 = rowWidth.
  for (let k = count - 1; k >= 1; k--) {
    const gap = (rowWidth - inset - itemWidth / 2) / k - itemWidth;
    if (gap >= MIN_GAP) return { fits: false, gap: Math.min(gap, MAX_GAP) };
  }
  return { fits: false, gap: MIN_GAP };
}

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
  /** How far the option row may run past the switcher's sides, to reach the screen or panel edge. */
  bleed?: number;
  /** The color behind the switcher, which the row's edges fade into. */
  fadeColor?: string;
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
  bleed = 0,
  fadeColor = colors.background,
}: Props) {
  const accent = useAccent();
  const [tab, setTab] = useState<ThemeTab>(initialTab);
  const [rowWidth, setRowWidth] = useState(0);
  // The row's scroll position as last reported, or null since the tab changed (the row then starts
  // at the selected option, wherever it was before).
  const [reportedX, setReportedX] = useState<number | null>(null);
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
  const { fits, gap } =
    rowWidth > 0
      ? rowSpacing(options.length, itemWidth, rowWidth, bleed)
      : { fits: false, gap: MIN_GAP };

  // Where the row starts on a tab: the selected option centered, as far as the row can scroll.
  const contentWidth = 2 * bleed + options.length * itemWidth + (options.length - 1) * gap;
  const maxX = Math.max(0, contentWidth - rowWidth);
  const selectedIndex = options.findIndex((o) => o.id === selectedId);
  const startX = fits
    ? 0
    : Math.min(
        maxX,
        Math.max(0, bleed + selectedIndex * (itemWidth + gap) - rowWidth / 2 + itemWidth / 2),
      );

  // Each tab gets a fresh row that starts at startX (contentOffset). On the very first layout the
  // row's width isn't known yet, so scroll once it is, a frame later, after the row has its content.
  useEffect(() => {
    if (fits || rowWidth === 0) return;
    const frame = requestAnimationFrame(() =>
      scroll.current?.scrollTo({ x: startX, animated: false }),
    );
    return () => cancelAnimationFrame(frame);
  }, [rowWidth]); // eslint-disable-line react-hooks/exhaustive-deps

  // Fade an edge only while there are more options beyond it.
  const scrollX = reportedX ?? startX;
  const fadeLeft = !fits && scrollX > 1;
  const fadeRight = !fits && scrollX < maxX - 1;

  function showTab(next: ThemeTab) {
    setTab(next);
    setReportedX(null);
  }

  return (
    <View style={[styles.container, dense && styles.containerDense]}>
      <View style={styles.tabs} accessibilityRole="tablist">
        <View style={styles.tabsBaseline} />
        {TABS.map((t) => {
          const selected = t.value === tab;
          return (
            <Pressable
              key={t.value}
              accessibilityRole="tab"
              accessibilityState={{ selected }}
              onPress={() => showTab(t.value)}
              android_ripple={{ color: 'rgba(255,255,255,0.08)' }}
              style={styles.tab}
            >
              <View style={[styles.tabLabel, dense && styles.tabLabelDense]}>
                <Text
                  numberOfLines={1}
                  style={[styles.tabText, selected && styles.tabTextSelected]}
                >
                  {t.label}
                </Text>
                {selected && <View style={[styles.indicator, { backgroundColor: accent }]} />}
              </View>
            </Pressable>
          );
        })}
      </View>

      {tab === 'layout' ? (
        <View style={[styles.row, dense && styles.rowDense, { marginHorizontal: -bleed }]}>
          <LayoutControls
            layout={layout}
            limits={catalog.layout}
            onChange={onLayoutChange}
            disabled={disabled}
            inset={bleed}
          />
        </View>
      ) : (
        <View style={[styles.row, dense && styles.rowDense, { marginHorizontal: -bleed }]}>
          <ScrollView
            key={tab}
            ref={scroll}
            contentOffset={{ x: startX, y: 0 }}
            horizontal
            showsHorizontalScrollIndicator={false}
            onLayout={(e) => setRowWidth(e.nativeEvent.layout.width)}
            onScroll={(e) => setReportedX(e.nativeEvent.contentOffset.x)}
            scrollEventThrottle={16}
            contentContainerStyle={[
              styles.rowContent,
              { gap, paddingHorizontal: bleed },
              fits && styles.rowContentFits,
            ]}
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
          {fadeLeft && <EdgeFade side="left" color={fadeColor} />}
          {fadeRight && <EdgeFade side="right" color={fadeColor} />}
        </View>
      )}
    </View>
  );
}

/** A soft fade into the background at one end of the option row. */
function EdgeFade({ side, color }: { side: 'left' | 'right'; color: string }) {
  const solid = color.startsWith('#') ? withAlpha(color, 1) : color;
  const clear = solid.replace(/,\s*[\d.]+\)$/, ',0)');
  return (
    <View
      pointerEvents="none"
      style={[
        styles.fade,
        side === 'left' ? styles.fadeLeft : styles.fadeRight,
        {
          backgroundImage: `linear-gradient(to ${side === 'left' ? 'left' : 'right'}, ${clear}, ${solid})`,
        },
      ]}
    />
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
    gap: 14,
  },
  containerDense: {
    gap: 8,
  },
  tabs: {
    flexDirection: 'row',
  },
  // The thin line the tabs sit on; the selected tab's indicator is drawn over it.
  tabsBaseline: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    height: 1,
    backgroundColor: colors.hairline,
  },
  tab: {
    flex: 1,
    alignItems: 'center',
  },
  tabLabel: {
    paddingTop: 10,
    paddingBottom: 11,
    paddingHorizontal: 2,
  },
  tabLabelDense: {
    paddingTop: 6,
    paddingBottom: 8,
  },
  tabText: {
    color: colors.textMuted,
    fontSize: 14,
    fontWeight: '600',
  },
  tabTextSelected: {
    color: colors.textPrimary,
  },
  // As wide as the label, with rounded top corners (Material tabs).
  indicator: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    height: 3,
    borderTopLeftRadius: 3,
    borderTopRightRadius: 3,
  },
  // Fixed height, so the switcher keeps its size on every tab.
  row: {
    height: 66,
  },
  rowDense: {
    height: 62,
  },
  fade: {
    position: 'absolute',
    top: 0,
    bottom: 0,
    width: FADE_WIDTH,
  },
  fadeLeft: {
    left: 0,
  },
  fadeRight: {
    right: 0,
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
