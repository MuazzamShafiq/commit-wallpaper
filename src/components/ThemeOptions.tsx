import type { ThemeCatalog, ThemeChoice } from '../../modules/wallpaper-engine';

/** Background family of the chosen theme, which decides the accent shade that gets drawn. */
export function familyOf(catalog: ThemeCatalog, theme: ThemeChoice): 'dark' | 'light' {
  return catalog.backgrounds.find((b) => b.id === theme.background)?.family ?? 'dark';
}
