import { requireNativeModule } from 'expo';

export type ScreenSize = { width: number; height: number };

export type RenderOptions = {
  /** Render a specific date (month is 1-based). Defaults to today. */
  year?: number;
  month?: number;
  day?: number;
  /** Which design to render. Defaults to the saved design. */
  design?: WallpaperDesign;
  /**
   * Keeps this render apart from the editor's preview, so several can be shown at once (letters,
   * digits and dashes). Each slot keeps only its latest render.
   */
  slot?: string;
  /** Renders at this fraction of the screen size (0.1–1), for small pictures. Defaults to 1. */
  scale?: number;
} & Partial<ThemeChoice> &
  Partial<LayoutChoice>;

/** A theme: background, texture and accent ids (see getThemeCatalog). Each defaults to the saved value. */
export type ThemeChoice = { background: string; texture: string; accent: string };

/**
 * Size and position of the dots and footer. `size` is a percent of the default size (it grows from
 * the top); `offset` moves everything down by that percent of the screen height (negative: up);
 * `footer` false hides the "31 days left" line without moving the dots.
 */
export type LayoutChoice = { size: number; offset: number; footer: boolean };

/** The range and step of each layout control; the renderer clamps anything outside it. */
export type LayoutLimits = {
  defaultSize: number;
  minSize: number;
  maxSize: number;
  sizeStep: number;
  defaultOffset: number;
  minOffset: number;
  maxOffset: number;
  offsetStep: number;
  defaultFooter: boolean;
};

export type ThemeCatalog = {
  backgrounds: { id: string; label: string; family: 'dark' | 'light'; color: string }[];
  textures: { id: string; label: string }[];
  /** Each accent has a shade for dark backgrounds and one for light backgrounds. */
  accents: { id: string; label: string; onDark: string; onLight: string }[];
  layout: LayoutLimits;
};

export type RenderedImage = ScreenSize & { uri: string };

export type RenderedYear = ScreenSize & { directory: string; count: number };

export type WallpaperTarget = 'lock' | 'home' | 'both';

/** 'year': the whole year in one grid. 'months': twelve mini month calendars. */
export type WallpaperDesign = 'year' | 'months';

export type EngineSettings = ThemeChoice &
  LayoutChoice & {
    target: WallpaperTarget;
    design: WallpaperDesign;
    /** Daily midnight updates (on by default; they start after the first Set wallpaper). */
    autoUpdate: boolean;
    /** First day of the week in the device's region: 1 = Sunday … 7 = Saturday. */
    firstDayOfWeek: number;
    /** yyyy-MM-dd of the last successful update, or null if never applied. */
    lastAppliedDate: string | null;
    /** True once the first-run intro has been finished or skipped. */
    onboardingDone: boolean;
  };

/**
 * The phone's maker (lowercase, e.g. "samsung", "google"), Android API level, and whether the clock
 * is set to 24-hour time.
 */
export type DeviceInfo = {
  manufacturer: string;
  brand: string;
  model: string;
  sdkInt: number;
  is24Hour: boolean;
};

/** System settings pages the app can open. */
export type SettingsPage = 'app-info' | 'display';

export type AppliedWallpaper = {
  target: WallpaperTarget;
  design: WallpaperDesign;
  appliedDate: string;
};

export type AutoUpdateStatus = {
  enabled: boolean;
  /** Enabled and the wallpaper has been set at least once, so the midnight alarm is armed. */
  active: boolean;
  /** False on Android 14+ until the user allows "Alarms & reminders"; updates may then run late. */
  exactAlarmsAllowed: boolean;
  /** Epoch millis of the next scheduled update, or null. */
  nextUpdateAt: number | null;
  lastAppliedDate: string | null;
  /** The most recent run of any kind, including quiet hourly checks that aren't logged. */
  lastCheck: string | null;
  /** Newest first: "2026-11-29 00:00:05 · alarm · updated". */
  log: string[];
};

/** Result of a daily-update run: 'updated', 'up-to-date', 'disabled', 'never-set' or 'failed: …'. */
export type UpdateResult = string;

export type SetWallpaperOptions = ThemeChoice &
  LayoutChoice & {
    target: WallpaperTarget;
    design: WallpaperDesign;
  };

type WallpaperEngineNativeModule = {
  getScreenSize(): ScreenSize;
  getSettings(): EngineSettings;
  setOnboardingDone(done: boolean): void;
  getDeviceInfo(): DeviceInfo;
  openSystemSettings(page: SettingsPage): void;
  getThemeCatalog(): ThemeCatalog;
  getSystemBarInsets(): { top: number; bottom: number };
  renderTextureSamples(backgroundId: string): Promise<Record<string, string>>;
  setWallpaper(options: SetWallpaperOptions): Promise<AppliedWallpaper>;
  renderPreview(options: RenderOptions): Promise<RenderedImage>;
  renderYear(year: number, options: RenderOptions): Promise<RenderedYear>;
  getAutoUpdateStatus(): AutoUpdateStatus;
  setAutoUpdate(enabled: boolean): Promise<AutoUpdateStatus>;
  openExactAlarmSettings(): void;
  ensureUpToDate(): Promise<UpdateResult>;
  runDailyUpdateNow(): Promise<UpdateResult>;
  debugMarkStale(): void;
};

const WallpaperEngine = requireNativeModule<WallpaperEngineNativeModule>('WallpaperEngine');

/** Physical screen size in portrait, in pixels. */
export function getScreenSize(): ScreenSize {
  return WallpaperEngine.getScreenSize();
}

/** Saved target, design, theme, layout and last update date (stored natively for the background job). */
export function getSettings(): EngineSettings {
  return WallpaperEngine.getSettings();
}

/** Marks the first-run intro as seen (true), or brings it back on the next launch (false). */
export function setOnboardingDone(done: boolean): void {
  WallpaperEngine.setOnboardingDone(done);
}

/** The phone's maker and Android version, so the intro shows only the tips that apply. */
export function getDeviceInfo(): DeviceInfo {
  return WallpaperEngine.getDeviceInfo();
}

/** Opens this app's App info page ("app-info") or the Display settings ("display"). */
export function openSystemSettings(page: SettingsPage): void {
  WallpaperEngine.openSystemSettings(page);
}

/** Renders today's wallpaper with the chosen design, theme and layout and applies it to the lock screen, home screen or both. */
export function setWallpaper(options: SetWallpaperOptions): Promise<AppliedWallpaper> {
  return WallpaperEngine.setWallpaper(options);
}

/** Status bar and navigation bar heights in dp (0 until the window is attached). */
export function getSystemBarInsets(): { top: number; bottom: number } {
  return WallpaperEngine.getSystemBarInsets();
}

/** File URIs of small sample tiles of every texture on a background, keyed by texture id. */
export function renderTextureSamples(backgroundId: string): Promise<Record<string, string>> {
  return WallpaperEngine.renderTextureSamples(backgroundId);
}

/** Every background, texture and accent, with the colors the renderer uses, and the layout limits. */
export function getThemeCatalog(): ThemeCatalog {
  return WallpaperEngine.getThemeCatalog();
}

/** Renders the wallpaper at screen resolution to a PNG in the app cache. */
export function renderPreview(options: RenderOptions = {}): Promise<RenderedImage> {
  return WallpaperEngine.renderPreview(options);
}

/** Dev tool: renders every day of `year` to the app cache, for scripts/pull-renders.mjs. */
export function renderYear(year: number, options: RenderOptions = {}): Promise<RenderedYear> {
  return WallpaperEngine.renderYear(year, options);
}

/** Daily-update state: on/off, next run, exact-alarm permission and the recent log. */
export function getAutoUpdateStatus(): AutoUpdateStatus {
  return WallpaperEngine.getAutoUpdateStatus();
}

/** Turns the daily midnight update on or off. */
export function setAutoUpdate(enabled: boolean): Promise<AutoUpdateStatus> {
  return WallpaperEngine.setAutoUpdate(enabled);
}

/** Android 14+: opens Settings › Alarms & reminders so updates can run exactly at midnight. */
export function openExactAlarmSettings(): void {
  WallpaperEngine.openExactAlarmSettings();
}

/** On app open: updates a stale wallpaper and re-arms the midnight alarm. */
export function ensureUpToDate(): Promise<UpdateResult> {
  return WallpaperEngine.ensureUpToDate();
}

/** Dev tool: runs the midnight update path right now. */
export function runDailyUpdateNow(): Promise<UpdateResult> {
  return WallpaperEngine.runDailyUpdateNow();
}

/** Dev tool: makes the saved wallpaper look out of date, to test the catch-up paths. */
export function debugMarkStale(): void {
  WallpaperEngine.debugMarkStale();
}
