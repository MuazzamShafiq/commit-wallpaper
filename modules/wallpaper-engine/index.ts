import { requireNativeModule } from 'expo';

export type ScreenSize = { width: number; height: number };

export type RenderOptions = {
  /** Render a specific date (month is 1-based). Defaults to today. */
  year?: number;
  month?: number;
  day?: number;
};

export type RenderedImage = ScreenSize & { uri: string };

export type RenderedYear = ScreenSize & { directory: string; count: number };

type WallpaperEngineNativeModule = {
  getScreenSize(): ScreenSize;
  renderPreview(options: RenderOptions): Promise<RenderedImage>;
  renderYear(year: number): Promise<RenderedYear>;
};

const WallpaperEngine = requireNativeModule<WallpaperEngineNativeModule>('WallpaperEngine');

/** Physical screen size in portrait, in pixels. */
export function getScreenSize(): ScreenSize {
  return WallpaperEngine.getScreenSize();
}

/** Renders the wallpaper at screen resolution to a PNG in the app cache. */
export function renderPreview(options: RenderOptions = {}): Promise<RenderedImage> {
  return WallpaperEngine.renderPreview(options);
}

/** Dev tool: renders every day of `year` to the app cache, for scripts/pull-renders.mjs. */
export function renderYear(year: number): Promise<RenderedYear> {
  return WallpaperEngine.renderYear(year);
}
