/**
 * What the Trello login and sync need from a browser.
 * `device.ios.ts` has the same things for the iPhone app.
 */

/** Trello only returns to addresses registered for the app, so logging in works on the real site. */
export const available =
  typeof location !== 'undefined' &&
  (location.origin === 'https://triple60.github.io' || location.hostname === 'localhost');

export const isApp: boolean = false;

export function read(name: string): string | null {
  try {
    return globalThis.localStorage?.getItem(name) ?? null;
  } catch {
    return null;
  }
}

export function write(name: string, value: string | null) {
  try {
    if (value === null) localStorage.removeItem(name);
    else localStorage.setItem(name, value);
  } catch {
    // Storage is off. The login then lasts as long as the page.
  }
}

const base64url = (bytes: Uint8Array) =>
  btoa(String.fromCharCode(...bytes))
    .replace(/\+/g, '-')
    .replace(/\//g, '_')
    .replace(/=+$/, '');

export const random = () => base64url(crypto.getRandomValues(new Uint8Array(32)));

export const sha256 = async (text: string) =>
  base64url(new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text))));

/** The registered return address. Every page of the app sits beside it. */
export function returnAddress() {
  const url = new URL('settings', location.href);
  return url.origin + url.pathname;
}

/** Shows Trello's login. Gives back the address it returned to, or null if this page is being left for it. */
export async function openLogin(page: string): Promise<string | null> {
  location.assign(page);
  return null;
}

export const openPage = (address: string): void => void window.open(address, '_blank', 'noopener');

/** Calls back when the app is opened again or the connection changes, and every so often while it is open. */
export function watch(wake: () => void, every: number) {
  const ifVisible = () => document.visibilityState === 'visible' && wake();
  const timer = setInterval(ifVisible, every);
  for (const event of ['focus', 'online', 'offline']) window.addEventListener(event, ifVisible);
  document.addEventListener('visibilitychange', ifVisible);
  return () => {
    clearInterval(timer);
    for (const event of ['focus', 'online', 'offline']) window.removeEventListener(event, ifVisible);
    document.removeEventListener('visibilitychange', ifVisible);
  };
}

/** False when there is certainly no connection. */
export const online = () => navigator.onLine;

/** Runs one piece of work at a time, across every open tab. */
export async function inTurn<T>(name: string, work: () => Promise<T>): Promise<T> {
  return globalThis.navigator?.locks ? navigator.locks.request(name, work) : work();
}
