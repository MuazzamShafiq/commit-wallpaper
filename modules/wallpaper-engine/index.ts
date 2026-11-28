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

type WallpaperEngineNativeModule = {
  getScreenSize(): ScreenSize;
  getSettings(): EngineSettings;
  setWallpaper(target: WallpaperTarget, design: WallpaperDesign): Promise<AppliedWallpaper>;
  renderPreview(options: RenderOptions): Promise<RenderedImage>;
  renderYear(year: number, design: WallpaperDesign): Promise<RenderedYear>;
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
