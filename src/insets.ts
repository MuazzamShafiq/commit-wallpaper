import { useEffect, useState } from 'react';
import { StatusBar } from 'react-native';

import { getSystemBarInsets } from '../modules/wallpaper-engine';

export type Insets = { top: number; bottom: number };

/** Fallbacks until the window reports its insets: Android's status bar height and a typical nav bar. */
const FALLBACK: Insets = { top: StatusBar.currentHeight ?? 24, bottom: 48 };

/**
 * Space taken by the status bar (top) and navigation bar (bottom), in dp, read natively. The app
 * draws edge to edge, so content must keep clear of both.
 */
export function useInsets(): Insets {
  const [insets, setInsets] = useState<Insets>(FALLBACK);
  useEffect(() => {
    // The window may report zero on the very first frame; read it once layout has settled.
    const timer = setTimeout(() => {
      const measured = getSystemBarInsets();
      if (measured.top > 0 || measured.bottom > 0) setInsets(measured);
    }, 0);
    return () => clearTimeout(timer);
  }, []);
  return insets;
}
