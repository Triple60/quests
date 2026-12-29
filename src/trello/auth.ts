import { Platform } from 'react-native';

/** Identifies the app, not a person. Filled in when the site is built. */
export const TRELLO_KEY = process.env.EXPO_PUBLIC_TRELLO_KEY ?? '';

/** The iPhone app will get its own login, kept in the Keychain. */
export const trelloAvailable = Platform.OS === 'web' && !!TRELLO_KEY;

const TOKEN = 'quests/trello-token';
const ENDED = 'quests/trello-ended';
const NONCE = 'quests/trello-nonce';
const DECLINED = 'quests/trello-declined';

const read = (name: string) => {
  try {
    return globalThis.localStorage?.getItem(name) ?? null;
  } catch {
    return null;
  }
};

export const getToken = () => read(TOKEN);

/** Whether Trello ended the login, rather than the user. Remembered, so a reload doesn't hide it. */
export const wasSignedOut = () => !getToken() && read(ENDED) !== null;

export function forgetToken(by: 'user' | 'trello') {
  try {
    localStorage.removeItem(TOKEN);
    if (by === 'trello') localStorage.setItem(ENDED, '1');
    else localStorage.removeItem(ENDED);
    localStorage.removeItem(DECLINED);
  } catch {
    // Nothing was stored.
  }
}

/** Whether the last trip to Trello came back without a login. */
export const wasDeclined = () => !getToken() && read(DECLINED) !== null;

/** Sends the browser to Trello's own page, which comes back with a token. */
export function connect() {
  const nonce = Array.from(crypto.getRandomValues(new Uint8Array(16)), (n) => n.toString(16).padStart(2, '0')).join('');
  localStorage.setItem(NONCE, nonce);
  // Every page of the app sits beside this one.
  const back = new URL('settings', location.href);
  back.search = `?view=trello&connect=${nonce}`;
  const page = new URL('https://trello.com/1/authorize');
  page.search = new URLSearchParams({
    key: TRELLO_KEY,
    name: 'Quests',
    scope: 'read,write',
    expiration: 'never',
    response_type: 'token',
    callback_method: 'fragment',
    return_url: back.href,
  }).toString();
  location.assign(page.href);
}

/**
 * Picks up the token on the way back from Trello and clears it from the address bar.
 * The nonce shows that this browser asked for it, so a crafted link can't sign you in to someone else's Trello.
 */
export function finishConnecting() {
  if (Platform.OS !== 'web' || typeof window === 'undefined') return;
  const url = new URL(location.href);
  const nonce = url.searchParams.get('connect');
  if (!nonce) return;
  const token = new URLSearchParams(url.hash.slice(1)).get('token');
  if (token && nonce === read(NONCE)) {
    localStorage.setItem(TOKEN, token);
    localStorage.removeItem(ENDED);
  }
  try {
    localStorage.removeItem(NONCE);
    if (getToken()) localStorage.removeItem(DECLINED);
    else localStorage.setItem(DECLINED, '1');
  } catch {
    // Storage is off, so there is nothing to clear.
  }
  url.searchParams.delete('connect');
  url.hash = '';
  history.replaceState(history.state, '', url.pathname + url.search);
}
