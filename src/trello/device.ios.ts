import * as Crypto from 'expo-crypto';
import * as SecureStore from 'expo-secure-store';
import * as WebBrowser from 'expo-web-browser';
import { AppState } from 'react-native';

import { APP_SCHEME, RETURN_ADDRESS } from './config';

/** The iPhone's version of `device.ts`. The login is kept in the Keychain and stays on this phone. */
const keychain = { keychainAccessible: SecureStore.AFTER_FIRST_UNLOCK_THIS_DEVICE_ONLY };
/** Keychain names can't contain a slash. */
const nameOf = (name: string) => name.replace(/\//g, '.');

export const available = true;
export const isApp: boolean = true;

export function read(name: string): string | null {
  try {
    return SecureStore.getItem(nameOf(name), keychain) || null;
  } catch {
    return null;
  }
}

/** Clearing writes an empty value, because deleting can't be done in step with the writes around it. */
export function write(name: string, value: string | null) {
  try {
    SecureStore.setItem(nameOf(name), value ?? '', keychain);
  } catch (error) {
    console.warn('Could not save to the Keychain', error);
  }
}

const urlSafe = (base64: string) => base64.replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');

export const random = () => urlSafe(btoa(String.fromCharCode(...Crypto.getRandomBytes(32))));

export const sha256 = async (text: string) =>
  urlSafe(
    await Crypto.digestStringAsync(Crypto.CryptoDigestAlgorithm.SHA256, text, {
      encoding: Crypto.CryptoEncoding.BASE64,
    }),
  );

export const returnAddress = () => RETURN_ADDRESS;

/** Trello returns to the website, which passes the answer on to the app. That closes the login sheet. */
export async function openLogin(page: string): Promise<string | null> {
  const result = await WebBrowser.openAuthSessionAsync(page, `${APP_SCHEME}://trello`);
  return result.type === 'success' ? result.url : null;
}

export const openPage = (address: string): void => void WebBrowser.openBrowserAsync(address);

export function watch(wake: () => void, every: number) {
  const timer = setInterval(() => AppState.currentState === 'active' && wake(), every);
  const listener = AppState.addEventListener('change', (state) => state === 'active' && wake());
  return () => {
    clearInterval(timer);
    listener.remove();
  };
}

/** Can't be told without asking, so a failed connection is taken for being offline. */
export const online = () => false;

const turns = new Map<string, Promise<unknown>>();

export function inTurn<T>(name: string, work: () => Promise<T>): Promise<T> {
  const turn = (turns.get(name) ?? Promise.resolve()).then(work, work);
  turns.set(name, turn);
  return turn;
}
