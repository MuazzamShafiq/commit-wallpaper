import { type ReactNode, useEffect, useState } from 'react';
import {
  Animated,
  Easing,
  type GestureResponderEvent,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
  useWindowDimensions,
} from 'react-native';

import {
  type RenderedImage,
  type ThemeCatalog,
  getDeviceInfo,
  getScreenSize,
  getSettings,
  openSystemSettings,
  renderPreview,
} from '../../modules/wallpaper-engine';
import { useInsets } from '../insets';
import { colors } from '../theme/colors';
import { CheckIcon } from './Icons';
import { BatterySettingsMock, Caption, LockClock, PhoneMock } from './OnboardingPictures';
import { ThemeSwitcher } from './ThemeSwitcher';

type Props = {
  catalog: ThemeCatalog;
  /** False on Android 14+ until "Alarms & reminders" is allowed. */
  exactAlarmsAllowed: boolean;
  onAllowExactAlarms: () => void;
  /** Finished or skipped. */
  onDone: () => void;
};

type Page = {
  key: string;
  title: string;
  body: string;
  picture: ReactNode;
  /** What the picture shows, for screen readers. */
  pictureLabel: string;
  /** A permission or settings shortcut under the text. */
  action?: ReactNode;
};

/** The intro's renders are small, so render them at half the screen size. */
const PICTURE_SCALE = 0.5;
const SIDE_PADDING = 24;
/** Caption under each phone in a pair, plus the gap above it. */
const CAPTION_SPACE = 32;
/** Height of the dense ThemeSwitcher under the phone on the "Make it fit" card. */
const SWITCHER_SPACE = 108;
/** The Layout tab needs about this much width to show all four controls; narrower screens scale it. */
const SWITCHER_MOCK_WIDTH = 380;
/** A swipe past this share of the width, or this fast (dp per ms), turns the card. */
const SWIPE_DISTANCE = 0.2;
const SWIPE_VELOCITY = 0.4;
/** A touch becomes a drag once it has moved this far sideways (dp). */
const DRAG_START = 12;

const pad = (n: number) => String(n).padStart(2, '0');
const formatDate = (date: Date) =>
  date.toLocaleDateString(undefined, { weekday: 'short', day: 'numeric', month: 'short' });

/**
 * Moves a row of cards with a transform and turns them on horizontal swipes.
 *
 * Built on raw touch events on purpose. A paging ScrollView's scrollTo didn't move the cards on
 * Android (Next did nothing, swipes went astray), and a PanResponder on the row was never asked to
 * take the gesture inside this Modal, while plain onTouchStart / Move / End always arrive.
 * `sync` keeps it in step with the component after each render.
 */
function createPager(onIndexChange: (index: number) => void) {
  const offset = new Animated.Value(0);
  const state = { index: 0, width: 0, count: 1 };
  // The touch in progress: where and when it started, and whether it became a horizontal drag.
  let touch: { x: number; y: number; time: number; dragging: boolean } | null = null;

  const settle = (page: number) => {
    const target = Math.max(0, Math.min(state.count - 1, page));
    state.index = target;
    onIndexChange(target);
    Animated.timing(offset, {
      toValue: -target * state.width,
      duration: 260,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: true,
    }).start();
  };

  const touchHandlers = {
    onTouchStart: (e: GestureResponderEvent) => {
      const { pageX, pageY, touches } = e.nativeEvent;
      touch = touches.length > 1 ? null : { x: pageX, y: pageY, time: Date.now(), dragging: false };
    },
    onTouchMove: (e: GestureResponderEvent) => {
      if (!touch) return;
      const dx = e.nativeEvent.pageX - touch.x;
      const dy = e.nativeEvent.pageY - touch.y;
      // Only a clearly horizontal drag turns cards; taps and vertical scrolls stay with the card.
      if (!touch.dragging && Math.abs(dx) > DRAG_START && Math.abs(dx) > Math.abs(dy) * 1.5) {
        touch.dragging = true;
      }
      if (!touch.dragging) return;
      // Past the first or last card, follow the finger only a little.
      const atEdge = (dx > 0 && state.index === 0) || (dx < 0 && state.index === state.count - 1);
      offset.setValue(-state.index * state.width + (atEdge ? dx / 4 : dx));
    },
    onTouchEnd: (e: GestureResponderEvent) => {
      if (!touch?.dragging) {
        touch = null;
        return;
      }
      const dx = e.nativeEvent.pageX - touch.x;
      const velocity = dx / Math.max(1, Date.now() - touch.time);
      touch = null;
      const step =
        dx < -state.width * SWIPE_DISTANCE || velocity < -SWIPE_VELOCITY
          ? 1
          : dx > state.width * SWIPE_DISTANCE || velocity > SWIPE_VELOCITY
            ? -1
            : 0;
      settle(state.index + step);
    },
    onTouchCancel: () => {
      if (touch?.dragging) settle(state.index);
      touch = null;
    },
  };

  const sync = (index: number, width: number, count: number) => {
    Object.assign(state, { index, width, count });
    offset.setValue(-index * width);
  };

  return { offset, settle, sync, touchHandlers };
}

/**
 * The first-run intro: a few swipeable cards, each a picture and a few lines, then the editor. Only
 * the tips that apply to this phone are shown (Samsung's sleeping apps, the Pixel's large clock).
 * Mount it only while it's open, so it always starts on the first card.
 */
export function Onboarding({ catalog, exactAlarmsAllowed, onAllowExactAlarms, onDone }: Props) {
  const window = useWindowDimensions();
  const insets = useInsets();
  const [device] = useState(getDeviceInfo);
  const [screen] = useState(getScreenSize);
  const [saved] = useState(getSettings);
  const [now] = useState(() => new Date());
  const [today, setToday] = useState<RenderedImage | null>(null);
  const [tomorrow, setTomorrow] = useState<RenderedImage | null>(null);
  const [index, setIndex] = useState(0);
  const [pager] = useState(() => createPager(setIndex));

  // Real renders of today and tomorrow with the saved design, theme and layout.
  useEffect(() => {
    let current = true;
    const next = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1);
    renderPreview({ slot: 'onboarding-today', scale: PICTURE_SCALE })
      .then((image) => current && setToday(image))
      .catch(() => undefined);
    renderPreview({
      slot: 'onboarding-tomorrow',
      scale: PICTURE_SCALE,
      year: next.getFullYear(),
      month: next.getMonth() + 1,
      day: next.getDate(),
    })
      .then((image) => current && setTomorrow(image))
      .catch(() => undefined);
    return () => {
      current = false;
    };
  }, [now]);

  const aspect = screen.width / screen.height;
  const contentWidth = window.width - SIDE_PADDING * 2;
  const pictureHeight = Math.round(Math.min(420, Math.max(220, window.height * 0.42)));
  // Two phones side by side, with room for the arrow between them and a caption under each.
  const pairHeight = Math.floor(
    Math.min(pictureHeight - CAPTION_SPACE, (contentWidth - 48) / 2 / aspect),
  );
  // Follow the phone's 12/24-hour setting, like its lock screen ("6:05" or "18:05").
  const clockText = (hours: number, minutes: number) =>
    device.is24Hour ? `${pad(hours)}:${pad(minutes)}` : `${hours % 12 || 12}:${pad(minutes)}`;
  const time = clockText(now.getHours(), now.getMinutes());
  const todayDate = formatDate(now);
  const tomorrowDate = formatDate(new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1));
  const switcherScale = Math.min(1, contentWidth / SWITCHER_MOCK_WIDTH);
  const isSamsung = device.manufacturer === 'samsung';
  const isPixel = device.manufacturer === 'google';

  const phone = (
    image: RenderedImage | null,
    height: number,
    clock: Parameters<typeof LockClock>[0]['variant'],
    clockTime: string,
    date: string,
  ) => (
    <PhoneMock image={image} height={height} aspectRatio={aspect}>
      <LockClock variant={clock} phoneHeight={height} time={clockTime} date={date} />
    </PhoneMock>
  );

  const pages: Page[] = [
    {
      key: 'year',
      title: 'Your year, one dot a day',
      body:
        `Every dot is a day of ${now.getFullYear()}. The filled dots are behind you, today is ` +
        'highlighted, and the rest are still ahead. Your phone shows it every time you pick it up.',
      pictureLabel: "Today's wallpaper on a lock screen",
      picture: phone(today, pictureHeight, 'standard', time, todayDate),
    },
    {
      key: 'midnight',
      title: 'It updates itself at midnight',
      body:
        'Set it once. Just after midnight Commit draws the new day, even when the app is closed. ' +
        'It all happens on your phone; nothing is sent anywhere.',
      pictureLabel: 'The wallpaper tonight, and after midnight with one more day filled in',
      picture: (
        <View style={styles.pair}>
          <View style={styles.pairItem}>
            {phone(today, pairHeight, 'standard', clockText(23, 59), todayDate)}
            <Caption text="Tonight" />
          </View>
          <Text style={[styles.arrow, { marginBottom: CAPTION_SPACE }]}>›</Text>
          <View style={styles.pairItem}>
            {phone(tomorrow, pairHeight, 'standard', clockText(0, 0), tomorrowDate)}
            <Caption text="After midnight" />
          </View>
        </View>
      ),
      action: exactAlarmsAllowed ? (
        <View style={styles.allowed}>
          <View style={styles.allowedMark}>
            <CheckIcon size={10} />
          </View>
          <Text style={styles.allowedText}>On-time updates are allowed.</Text>
        </View>
      ) : (
        <Callout
          title="Allow on-time updates"
          text="Android asks before an app can run at an exact time. Without it, the update can arrive hours late."
          button="Allow"
          onPress={onAllowExactAlarms}
        />
      ),
    },
    ...(isSamsung
      ? [
          {
            key: 'samsung',
            title: 'Keep Commit awake',
            body:
              "Samsung puts apps you don't open often to sleep, and a sleeping app can't update at " +
              'midnight. In App info, tap Battery and choose Unrestricted.',
            pictureLabel: 'Samsung battery settings with Unrestricted selected',
            picture: <BatterySettingsMock width={Math.min(contentWidth, 320)} />,
            action: (
              <Callout button="Open App info" onPress={() => openSystemSettings('app-info')} />
            ),
          },
        ]
      : []),
    {
      key: 'layout',
      title: 'Make it fit your phone',
      body:
        'Every phone puts its clock, charging info and fingerprint sensor in a different place. ' +
        'In the Layout tab you can resize the dots, move them up or down, or turn the footer off ' +
        'for dots only.',
      pictureLabel: 'The wallpaper above the Layout tab with Size, Position and Footer controls',
      picture: (
        <View style={styles.layoutPicture}>
          {phone(today, pictureHeight - SWITCHER_SPACE, 'standard', time, todayDate)}
          <View
            pointerEvents="none"
            importantForAccessibility="no-hide-descendants"
            style={[styles.switcherMock, { width: contentWidth }]}
          >
            <View style={{ width: SWITCHER_MOCK_WIDTH, transform: [{ scale: switcherScale }] }}>
              <ThemeSwitcher
                catalog={catalog}
                theme={{
                  background: saved.background,
                  texture: saved.texture,
                  accent: saved.accent,
                }}
                onChange={() => undefined}
                layout={{ size: saved.size, offset: saved.offset, footer: saved.footer }}
                onLayoutChange={() => undefined}
                textureSamples={{}}
                initialTab="layout"
                dense
              />
            </View>
          </View>
        </View>
      ),
    },
    ...(isPixel
      ? [
          {
            key: 'pixel',
            title: 'Pixel tip: use the small clock',
            body:
              "With no notifications, the Pixel's large clock sits right on top of the dots. To turn " +
              'it off, go to Settings › Display › Lock screen and switch off Double-line clock. On ' +
              "newer Pixels it's under Wallpaper & style › Clock size › Small.",
            pictureLabel:
              'The large double-line clock covering the dots, next to the small clock leaving them clear',
            picture: (
              <View style={styles.pair}>
                <View style={styles.pairItem}>
                  {phone(today, pairHeight, 'pixel-large', time, todayDate)}
                  <Caption text="Double-line clock" mark="bad" />
                </View>
                <View style={styles.pairGap} />
                <View style={styles.pairItem}>
                  {phone(today, pairHeight, 'pixel-small', time, todayDate)}
                  <Caption text="Small clock" mark="good" />
                </View>
              </View>
            ),
            action: (
              <Callout
                button="Open Display settings"
                onPress={() => openSystemSettings('display')}
              />
            ),
          },
        ]
      : []),
  ];

  const last = index === pages.length - 1;

  // Keep the swipe handler's view of the pager current, and the row in place if the width changes.
  useEffect(() => {
    pager.sync(index, window.width, pages.length);
  }, [pager, index, window.width, pages.length]);

  return (
    <Modal
      visible
      animationType="fade"
      statusBarTranslucent
      navigationBarTranslucent
      onRequestClose={() => (index > 0 ? pager.settle(index - 1) : onDone())}
    >
      <View style={[styles.screen, { paddingTop: insets.top, paddingBottom: insets.bottom + 16 }]}>
        <View style={styles.topBar}>
          {!last && (
            <Pressable accessibilityRole="button" onPress={onDone} hitSlop={12}>
              <Text style={styles.skip}>Skip</Text>
            </Pressable>
          )}
        </View>

        <View style={styles.pager} {...pager.touchHandlers}>
          <Animated.View
            style={[
              styles.track,
              { width: window.width * pages.length, transform: [{ translateX: pager.offset }] },
            ]}
          >
            {pages.map((page, i) => (
              <ScrollView
                key={page.key}
                style={{ width: window.width }}
                contentContainerStyle={styles.page}
                showsVerticalScrollIndicator={false}
                // Only the card on screen is visible to screen readers.
                importantForAccessibility={i === index ? 'auto' : 'no-hide-descendants'}
              >
                <View
                  accessible
                  accessibilityRole="image"
                  accessibilityLabel={page.pictureLabel}
                  style={[styles.picture, { height: pictureHeight }]}
                >
                  {page.picture}
                </View>
                <Text style={styles.title} accessibilityRole="header">
                  {page.title}
                </Text>
                <Text style={styles.body}>{page.body}</Text>
                {page.action}
              </ScrollView>
            ))}
          </Animated.View>
        </View>

        <View style={styles.footer}>
          <View style={styles.dots}>
            {pages.map((page, i) => (
              <View key={page.key} style={[styles.dot, i === index && styles.dotActive]} />
            ))}
          </View>
          <Pressable
            accessibilityRole="button"
            onPress={() => (last ? onDone() : pager.settle(index + 1))}
            style={({ pressed }) => [styles.button, pressed && styles.pressed]}
          >
            <Text style={styles.buttonText}>{last ? 'Start' : 'Next'}</Text>
          </Pressable>
        </View>
      </View>
    </Modal>
  );
}

type CalloutProps = { title?: string; text?: string; button: string; onPress: () => void };

/** A grey box with an optional explanation and a button that opens a system setting. */
function Callout({ title, text, button, onPress }: CalloutProps) {
  return (
    <View style={title || text ? styles.callout : null}>
      {title && <Text style={styles.calloutTitle}>{title}</Text>}
      {text && <Text style={styles.calloutText}>{text}</Text>}
      <Pressable
        accessibilityRole="button"
        onPress={onPress}
        style={({ pressed }) => [styles.calloutButton, pressed && styles.pressed]}
      >
        <Text style={styles.calloutButtonText}>{button}</Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: colors.background,
  },
  topBar: {
    height: 48,
    paddingHorizontal: SIDE_PADDING,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'flex-end',
  },
  skip: {
    color: colors.textMuted,
    fontSize: 15,
    fontWeight: '600',
  },
  pager: {
    flex: 1,
    overflow: 'hidden',
  },
  track: {
    flex: 1,
    flexDirection: 'row',
  },
  switcherMock: {
    height: SWITCHER_SPACE - 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  page: {
    paddingHorizontal: SIDE_PADDING,
    paddingBottom: 16,
    gap: 14,
  },
  picture: {
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 10,
  },
  pair: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  pairItem: {
    alignItems: 'center',
    gap: 8,
  },
  pairGap: {
    width: 24,
  },
  arrow: {
    color: colors.textMuted,
    fontSize: 32,
    width: 24,
    textAlign: 'center',
  },
  layoutPicture: {
    alignItems: 'center',
    gap: 12,
  },
  title: {
    color: colors.textPrimary,
    fontSize: 24,
    fontWeight: '700',
  },
  body: {
    color: colors.textMuted,
    fontSize: 15,
    lineHeight: 22,
  },
  callout: {
    backgroundColor: colors.surface,
    borderRadius: 14,
    padding: 14,
    gap: 6,
  },
  calloutTitle: {
    color: colors.textPrimary,
    fontSize: 15,
    fontWeight: '600',
  },
  calloutText: {
    color: colors.textMuted,
    fontSize: 13,
    lineHeight: 19,
  },
  calloutButton: {
    alignSelf: 'flex-start',
    marginTop: 4,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: colors.accent,
    paddingHorizontal: 14,
    paddingVertical: 8,
  },
  calloutButtonText: {
    color: colors.accent,
    fontSize: 14,
    fontWeight: '600',
  },
  allowed: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  allowedMark: {
    width: 18,
    height: 18,
    borderRadius: 9,
    backgroundColor: colors.successBadge,
    alignItems: 'center',
    justifyContent: 'center',
  },
  allowedText: {
    color: colors.textPrimary,
    fontSize: 14,
  },
  footer: {
    paddingHorizontal: SIDE_PADDING,
    paddingTop: 8,
    gap: 16,
  },
  dots: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: 8,
  },
  dot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: colors.dotFuture,
  },
  dotActive: {
    backgroundColor: colors.accent,
  },
  button: {
    backgroundColor: colors.accent,
    borderRadius: 14,
    height: 48,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pressed: {
    opacity: 0.7,
  },
  buttonText: {
    color: colors.textPrimary,
    fontSize: 16,
    fontWeight: '700',
  },
});
