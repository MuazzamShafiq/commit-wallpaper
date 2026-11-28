import type { WallpaperDesign, WallpaperTarget } from '../modules/wallpaper-engine';
import type { SegmentOption } from './components/SegmentedControl';

/** Picker options shared by the main screen and the full-screen preview. */
export const DESIGN_OPTIONS: SegmentOption<WallpaperDesign>[] = [
  { value: 'year', label: 'Year' },
  { value: 'months', label: 'Months' },
];

export const TARGET_OPTIONS: SegmentOption<WallpaperTarget>[] = [
  { value: 'lock', label: 'Lock screen' },
  { value: 'home', label: 'Home screen' },
  { value: 'both', label: 'Both' },
];

/** How a target reads in a sentence: "Wallpaper set on your lock screen". */
export const TARGET_NAMES: Record<WallpaperTarget, string> = {
  lock: 'lock screen',
  home: 'home screen',
  both: 'lock and home screens',
};
