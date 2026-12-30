/** Identifies the app to Trello. Public by design: the login page's address contains it. */
export const CLIENT_ID = 'eFDGMwwJTzsAvbQXt1gwMjOZKkvY2CNT';

/** Boards only, and only in the workspace named when logging in. `offline_access` allows renewing. */
export const SCOPES = 'read:board:trello write:board:trello offline_access';

/** The one address Trello returns to after a login. It passes the iPhone app's logins on to the app. */
export const RETURN_ADDRESS = 'https://triple60.github.io/quests/settings';

/** Marks a login that was started in the iPhone app. Never appears in one started in a browser. */
export const FROM_APP = 'app.';

export const APP_SCHEME = 'quests';
