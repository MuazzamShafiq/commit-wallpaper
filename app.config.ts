import type { ConfigContext, ExpoConfig } from 'expo/config';

/**
 * Permissions from Expo's prebuild template that Commit doesn't use. Release builds block them, so the
 * Play listing shows only what the app needs: set wallpaper, exact alarms and starting after a restart
 * (those three come from modules/wallpaper-engine). Commit never touches the network.
 *
 * Development builds keep them: they need INTERNET to reach Metro, and the dev tools use the overlay.
 */
const UNUSED_IN_RELEASE = [
  'android.permission.INTERNET',
  'android.permission.SYSTEM_ALERT_WINDOW',
  'android.permission.READ_EXTERNAL_STORAGE',
  'android.permission.WRITE_EXTERNAL_STORAGE',
  'android.permission.VIBRATE',
];

/** Set by the release profiles (preview, production) in eas.json. */
const isReleaseBuild = process.env.COMMIT_RELEASE_BUILD === '1';

/** app.json holds the config; this only adds what depends on the kind of build. */
export default ({ config }: ConfigContext): ExpoConfig => ({
  ...config,
  name: config.name ?? 'Commit',
  slug: config.slug ?? 'commit',
  android: {
    ...config.android,
    blockedPermissions: isReleaseBuild ? UNUSED_IN_RELEASE : [],
  },
});
