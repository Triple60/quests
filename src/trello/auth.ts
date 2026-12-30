import { Credentials, send, SignedOut } from './api';
import { APP_SCHEME, CLIENT_ID, FROM_APP, SCOPES } from './config';
import { available, inTurn, isApp, openLogin, random, read, returnAddress, sha256, write } from './device';

/**
 * Trello's OAuth 2.0 login, for an app with no server and so no secret.
 * An access token lasts an hour. A refresh token gets the next pair, works once, and lasts 90 days.
 */
type Login = { id: string; access: string; expires: number; refresh: string };

const LOGIN = 'quests/trello-login';
const WORKSPACE = 'quests/trello-workspace';
/** What a login in progress needs when it comes back. */
const STARTED = 'quests/trello-started';
const ENDED = 'quests/trello-ended';
const DECLINED = 'quests/trello-declined';

const TOKENS = 'https://auth.atlassian.com/oauth/token';
/** Renew a little early, so a token can't run out mid-sync. */
const MARGIN = 3 * 60_000;

const parse = <T>(text: string | null): T | null => {
  try {
    return text ? (JSON.parse(text) as T) : null;
  } catch {
    return null;
  }
};

const readLogin = () => parse<Login>(read(LOGIN));
let pending: { code: string; verifier: string } | null = null;

export const isLoggedIn = () => !!(pending || readLogin());

/** Changes when someone disconnects or logs in again. */
export const loginId = () => readLogin()?.id;

/** Whether Trello ended the login, rather than the user. Remembered, so a reload doesn't hide it. */
export const wasSignedOut = () => !isLoggedIn() && read(ENDED) !== null;

/** Whether the last trip to Trello came back without a login. */
export const wasDeclined = () => read(DECLINED) !== null;

/** Finds the id in what was pasted, if there is exactly one. */
export function findWorkspaceId(text: string) {
  const words = text.toLowerCase().split(/[^0-9a-z]+/);
  const ids = new Set(words.filter((word) => /^[0-9a-f]{24}$/.test(word)));
  return ids.size === 1 ? [...ids][0] : null;
}

/** The workspace to ask for. Typed in by the user and kept on this device, so it stays out of the code. */
export const workspaceId = () => read(WORKSPACE);

/**
 * Opens Trello's own login page, which comes back with a one-time code.
 * Resolves to true once it has. In a browser it never does, because the page is left behind.
 */
export async function connect(workspace: string): Promise<boolean> {
  write(WORKSPACE, workspace);
  // The code is useless without the verifier, which never leaves this device until it is exchanged.
  const verifier = random();
  const state = (isApp ? FROM_APP : '') + random();
  const challenge = await sha256(verifier);
  write(STARTED, JSON.stringify({ state, verifier }));
  const page = new URL('https://auth.atlassian.com/authorize');
  page.search = new URLSearchParams({
    client_id: CLIENT_ID,
    scope: SCOPES,
    redirect_uri: returnAddress(),
    state,
    response_type: 'code',
    prompt: 'consent',
    // Trello limits the login to this workspace, and turns down a request that doesn't name one.
    resource: `ari:cloud:trello::workspace/${workspace}`,
    code_challenge: challenge,
    code_challenge_method: 'S256',
  }).toString();
  const back = await openLogin(page.href);
  if (!back) return false;
  accept(new URL(back));
  return true;
}

/**
 * Takes the code from the address we came back to.
 * The state shows that this device asked for it, so a crafted link can't sign you in to someone else's Trello.
 */
function accept({ searchParams }: URL) {
  const code = searchParams.get('code');
  const started = parse<{ state: string; verifier: string }>(read(STARTED));
  if (!started || started.state !== searchParams.get('state')) return;
  if (code) pending = { code, verifier: started.verifier };
  write(STARTED, null);
  write(DECLINED, code ? null : '1');
}

/** In a browser: picks up a login on the way back, and clears it from the address bar. */
export function finishConnecting() {
  if (isApp || !available) return;
  const url = new URL(location.href);
  const state = url.searchParams.get('state');
  if (!state) return;
  history.replaceState(history.state, '', `${url.pathname}?view=trello`);
  if (state.startsWith(FROM_APP)) returnToApp(url.search);
  else accept(url);
}

/** The iPhone app logs in through this site. Its code is no use here: only the app holds the verifier. */
function returnToApp(answer: string) {
  const link = document.createElement('a');
  link.href = `${APP_SCHEME}://trello${answer}`;
  link.textContent = 'Return to Quests';
  link.style.cssText =
    'position:fixed;inset:0;z-index:9;display:flex;align-items:center;justify-content:center;' +
    'background:#12363D;color:#F1F4EA;font:600 20px system-ui';
  document.body.append(link);
  location.replace(link.href);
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
      redirect_uri: returnAddress(),
    });
    write(LOGIN, JSON.stringify({ id: random(), ...tokens }));
    write(ENDED, null);
  } catch (error) {
    write(DECLINED, '1');
    console.warn('Trello login failed', error);
  }
}

/** One renewal at a time, because a refresh token only works once. */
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
  return inTurn('quests-trello-login', work);
}

export async function credentials(rejected: boolean): Promise<Credentials> {
  let login = readLogin();
  if (login) {
    if (rejected || login.expires - Date.now() < MARGIN) login = await renew(login);
    return { headers: { Authorization: `Bearer ${login.access}` } };
  }
  throw new SignedOut('Not logged in');
}

export function forgetLogin(by: 'user' | 'trello') {
  write(LOGIN, null);
  write(DECLINED, null);
  write(ENDED, by === 'trello' ? '1' : null);
}
