import { Platform } from 'react-native';

/** Identifies the app to Trello. Public by design: the login page's address contains it. */
export const CLIENT_ID = 'eFDGMwwJTzsAvbQXt1gwMjOZKkvY2CNT';

/** Boards only, and only in the workspace chosen when logging in. `offline_access` allows renewing. */
export const SCOPES = 'read:board:trello write:board:trello offline_access';

/** Only needed to keep an older login going until it has been replaced. */
export const LEGACY_KEY = process.env.EXPO_PUBLIC_TRELLO_KEY ?? '';

/**
 * Trello only returns to addresses registered for the app, so logging in works on the real site.
 * The iPhone app will get its own login, kept in the Keychain.
 */
export const trelloAvailable =
  Platform.OS === 'web' &&
  typeof location !== 'undefined' &&
  (location.origin === 'https://triple60.github.io' || location.hostname === 'localhost');
