/** Couldn't reach Trello, or it asked us to slow down. Worth trying again later. */
export class Unreachable extends Error {}

/** The login was cancelled or has expired. */
export class SignedOut extends Error {}

/** Trello understood the request and said no. */
export class Refused extends Error {
  constructor(
    readonly status: number,
    message: string,
  ) {
    super(message);
  }
}

type Params = Record<string, string | number | boolean | undefined>;

/** Stays under Trello's limit of 100 requests in 10 seconds. */
const GAP = 120;

export type Api = ReturnType<typeof createApi>;

export function createApi(key: string, token: string) {
  let next = 0;

  async function request<T>(method: 'GET' | 'POST' | 'PUT' | 'DELETE', path: string, params: Params = {}): Promise<T> {
    const wait = next - Date.now();
    next = Math.max(next, Date.now()) + GAP;
    if (wait > 0) await new Promise((done) => setTimeout(done, wait));

    const query = new URLSearchParams({ key, token });
    const body = method === 'GET' ? query : new URLSearchParams();
    for (const [name, value] of Object.entries(params)) if (value !== undefined) body.set(name, String(value));

    const abort = new AbortController();
    const timer = setTimeout(() => abort.abort(), 25_000);
    let response: Response;
    let text: string;
    try {
      response = await fetch(`https://api.trello.com/1${path}?${query}`, {
        method,
        body: method === 'GET' ? undefined : body,
        signal: abort.signal,
      });
      text = await response.text();
    } catch {
      throw new Unreachable('No connection to Trello');
    } finally {
      clearTimeout(timer);
    }
    if (response.ok) {
      try {
        return JSON.parse(text) as T;
      } catch {
        throw new Unreachable('Unexpected answer from Trello');
      }
    }
    if (response.status === 401 && /invalid (app )?(token|key)|expired|revoked/i.test(text)) throw new SignedOut(text);
    if (response.status === 429 || response.status >= 500) throw new Unreachable(text);
    throw new Refused(response.status, text);
  }

  return {
    get: <T>(path: string, params?: Params) => request<T>('GET', path, params),
    post: <T>(path: string, params?: Params) => request<T>('POST', path, params),
    put: <T>(path: string, params?: Params) => request<T>('PUT', path, params),
    delete: <T>(path: string) => request<T>('DELETE', path),
  };
}
