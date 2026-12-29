import { Platform } from 'react-native';

import { Credentials, send, SignedOut } from './api';
import { CLIENT_ID, LEGACY_KEY, SCOPES, trelloAvailable } from './config';

/**
 * Trello's OAuth 2.0 login, for an app with no server and so no secret.
 * An access token lasts an hour. A refresh token gets the next pair, works once, and lasts 90 days.
 */
type Login = { id: string; access: string; expires: number; refresh: string };

const LOGIN = 'quests/trello-login';
const LEGACY = 'quests/trello-token';
/** What a login in progress needs when it comes back. */
const STARTED = 'quests/trello-started';
const ENDED = 'quests/trello-ended';
const DECLINED = 'quests/trello-declined';

const TOKENS = 'https://auth.atlassian.com/oauth/token';
/** Renew a little early, so a token can't run out mid-sync. */
const MARGIN = 3 * 60_000;

const read = (name: string) => {
  try {
    return globalThis.localStorage?.getItem(name) ?? null;
  } catch {
    return null;
  }
};

const write = (name: string, value: string | null) => {
  try {
    if (value === null) localStorage.removeItem(name);
    else localStorage.setItem(name, value);
  } catch {
    // Storage is off. The login then lasts as long as the page.
  }
};

const parse = <T>(text: string | null): T | null => {
  try {
    return text ? (JSON.parse(text) as T) : null;
  } catch {
    return null;
  }
};

const readLogin = () => parse<Login>(read(LOGIN));
const legacyToken = () => (LEGACY_KEY ? read(LEGACY) : null);

let pending: { code: string; verifier: string } | null = null;

export const isLoggedIn = () => !!(pending || readLogin() || legacyToken());

/** Changes when someone disconnects or logs in again. */
export const loginId = () => readLogin()?.id ?? legacyToken();

/** The older login can open every board on the account. */
export const usesLegacyLogin = () => !pending && !readLogin() && !!legacyToken();

/** Whether Trello ended the login, rather than the user. Remembered, so a reload doesn't hide it. */
export const wasSignedOut = () => !isLoggedIn() && read(ENDED) !== null;

/** Whether the last trip to Trello came back without a login. */
export const wasDeclined = () => read(DECLINED) !== null;

const base64url = (bytes: Uint8Array) =>
  btoa(String.fromCharCode(...bytes))
    .replace(/\+/g, '-')
    .replace(/\//g, '_')
    .replace(/=+$/, '');

const random = () => base64url(crypto.getRandomValues(new Uint8Array(32)));

/** The registered return address. Every page of the app sits beside it. */
const callback = () => {
  const url = new URL('settings', location.href);
  return url.origin + url.pathname;
};

/** Sends the browser to Trello's own login page, which comes back with a one-time code. */
export async function connect() {
  // The code is useless without the verifier, which never leaves this browser until it is exchanged.
  const verifier = random();
  const state = random();
  const challenge = base64url(
    new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(verifier))),
  );
  write(STARTED, JSON.stringify({ state, verifier }));
  const page = new URL('https://auth.atlassian.com/authorize');
  page.search = new URLSearchParams({
    client_id: CLIENT_ID,
    scope: SCOPES,
    redirect_uri: callback(),
    state,
    response_type: 'code',
    prompt: 'consent',
    code_challenge: challenge,
    code_challenge_method: 'S256',
  }).toString();
  location.assign(page.href);
}

/**
 * Picks up the code on the way back and clears it from the address bar.
 * The state shows that this browser asked for it, so a crafted link can't sign you in to someone else's Trello.
 */
export function finishConnecting() {
  if (Platform.OS !== 'web' || !trelloAvailable) return;
  const url = new URL(location.href);
  const state = url.searchParams.get('state');
  if (!state) return;
  const code = url.searchParams.get('code');
  const started = parse<{ state: string; verifier: string }>(read(STARTED));
  if (started?.state === state) {
    if (code) pending = { code, verifier: started.verifier };
    write(STARTED, null);
    write(DECLINED, code ? null : '1');
  }
  history.replaceState(history.state, '', `${url.pathname}?view=trello`);
}

async function askForTokens(body: Record<string, string>): Promise<Omit<Login, 'id'>> {
  const answer = await send(TOKENS, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ client_id: CLIENT_ID, ...body }),
  });
  const tokens = parse<{ access_token?: string; refresh_token?: string; expires_in?: number }>(answer.text);
  if (!answer.ok || !tokens?.access_token || !tokens.refresh_token) throw new SignedOut(answer.text);
  return {
    access: tokens.access_token,
    refresh: tokens.refresh_token,
    expires: Date.now() + (tokens.expires_in ?? 3600) * 1000,
  };
}

/** Turns a code we came back with into a login. Does nothing if there isn't one. */
export async function completeLogin() {
  if (!pending) return;
  const { code, verifier } = pending;
  pending = null;
  try {
    const tokens = await askForTokens({
      grant_type: 'authorization_code',
      code,
      code_verifier: verifier,
      redirect_uri: callback(),
    });
    write(LOGIN, JSON.stringify({ id: random(), ...tokens }));
    write(ENDED, null);
  } catch (error) {
    write(DECLINED, '1');
    console.warn('Trello login failed', error);
  }
}

/** One renewal at a time across tabs, because a refresh token only works once. */
async function renew(old: Login): Promise<Login> {
  const work = async () => {
    const now = readLogin();
    if (!now) throw new SignedOut('Disconnected');
    // Another tab got here first.
    if (now.access !== old.access) return now;
    const renewed = {
      id: now.id,
      ...(await askForTokens({ grant_type: 'refresh_token', refresh_token: now.refresh })),
    };
    write(LOGIN, JSON.stringify(renewed));
    return renewed;
  };
  return globalThis.navigator?.locks ? navigator.locks.request('quests-trello-login', work) : work();
}

export async function credentials(rejected: boolean): Promise<Credentials> {
  let login = readLogin();
  if (login) {
    if (rejected || login.expires - Date.now() < MARGIN) login = await renew(login);
    return { headers: { Authorization: `Bearer ${login.access}` } };
  }
  const token = legacyToken();
  if (token && !rejected) return { query: { key: LEGACY_KEY, token } };
  throw new SignedOut('Not logged in');
}

/** Cancels the older login, which could open every board. */
export async function retireLegacyLogin() {
  const token = legacyToken();
  if (!token) return;
  const answer = await send(
    `https://api.trello.com/1/tokens/${token}?${new URLSearchParams({ key: LEGACY_KEY, token })}`,
    { method: 'DELETE' },
  );
  // Already cancelled counts as done.
  if (answer.ok || answer.status === 401 || answer.status === 404) write(LEGACY, null);
}

export async function forgetLogin(by: 'user' | 'trello') {
  write(LOGIN, null);
  write(DECLINED, null);
  write(ENDED, by === 'trello' ? '1' : null);
  await retireLegacyLogin().catch(() => {});
  write(LEGACY, null);
}
