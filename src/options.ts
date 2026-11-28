import type { WallpaperDesign } from '../modules/wallpaper-engine';
import type { SegmentOption } from './components/SegmentedControl';

/** Year | Months, shared by the main screen and the full-screen preview. */
export const DESIGN_OPTIONS: SegmentOption<WallpaperDesign>[] = [
  { value: 'year', label: 'Year' },
  { value: 'months', label: 'Months' },
];
