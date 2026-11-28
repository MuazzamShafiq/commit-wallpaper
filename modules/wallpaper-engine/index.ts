import { requireNativeModule } from 'expo';

export type ScreenSize = { width: number; height: number };

export type RenderOptions = {
  /** Render a specific date (month is 1-based). Defaults to today. */
  year?: number;
  month?: number;
  day?: number;
  /** Which design to render. Defaults to the saved design. */
  design?: WallpaperDesign;
};

export type RenderedImage = ScreenSize & { uri: string };

export type RenderedYear = ScreenSize & { directory: string; count: number };

export type WallpaperTarget = 'lock' | 'home' | 'both';

/** 'dots': one grid for the whole year. 'months': twelve mini month calendars. */
export type WallpaperDesign = 'dots' | 'months';

export type EngineSettings = {
  target: WallpaperTarget;
  design: WallpaperDesign;
  /** Daily midnight updates (on by default; they start after the first Set wallpaper). */
  autoUpdate: boolean;
  /** First day of the week in the device's region: 1 = Sunday … 7 = Saturday. */
  firstDayOfWeek: number;
  /** yyyy-MM-dd of the last successful update, or null if never applied. */
  lastAppliedDate: string | null;
};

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

type WallpaperEngineNativeModule = {
  getScreenSize(): ScreenSize;
  getSettings(): EngineSettings;
  setWallpaper(target: WallpaperTarget, design: WallpaperDesign): Promise<AppliedWallpaper>;
  renderPreview(options: RenderOptions): Promise<RenderedImage>;
  renderYear(year: number, design: WallpaperDesign): Promise<RenderedYear>;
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

/** Saved target, design and last update date (stored natively for the background job). */
export function getSettings(): EngineSettings {
  return WallpaperEngine.getSettings();
}

/** Renders today's wallpaper in `design` and applies it to the lock screen, home screen or both. */
export function setWallpaper(
  target: WallpaperTarget,
  design: WallpaperDesign,
): Promise<AppliedWallpaper> {
  return WallpaperEngine.setWallpaper(target, design);
}

/** Renders the wallpaper at screen resolution to a PNG in the app cache. */
export function renderPreview(options: RenderOptions = {}): Promise<RenderedImage> {
  return WallpaperEngine.renderPreview(options);
}

/** Dev tool: renders every day of `year` to the app cache, for scripts/pull-renders.mjs. */
export function renderYear(year: number, design: WallpaperDesign): Promise<RenderedYear> {
  return WallpaperEngine.renderYear(year, design);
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
