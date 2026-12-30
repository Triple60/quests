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

export type Credentials = { headers: Record<string, string> };

/** Stays under Trello's limit of 100 requests in 10 seconds. */
const GAP = 120;

/** One request with a time limit. Anything that stops an answer arriving is `Unreachable`. */
export async function send(url: string, options: RequestInit) {
  const abort = new AbortController();
  const timer = setTimeout(() => abort.abort(), 25_000);
  try {
    const response = await fetch(url, { ...options, signal: abort.signal });
    const text = await response.text();
    if (response.status === 429 || response.status >= 500) throw new Unreachable(text);
    return { ok: response.ok, status: response.status, text };
  } catch (error) {
    throw error instanceof Unreachable ? error : new Unreachable('No connection to Trello');
  } finally {
    clearTimeout(timer);
  }
}

export type Api = ReturnType<typeof createApi>;

/** `credentials(true)` is asked for when Trello rejects the current ones. It throws `SignedOut` if there are none. */
export function createApi(credentials: (rejected: boolean) => Promise<Credentials>) {
  let next = 0;

  async function request<T>(method: 'GET' | 'POST' | 'PUT' | 'DELETE', path: string, params: Params = {}): Promise<T> {
    const wait = next - Date.now();
    next = Math.max(next, Date.now()) + GAP;
    if (wait > 0) await new Promise((done) => setTimeout(done, wait));

    const values = new URLSearchParams();
    for (const [name, value] of Object.entries(params)) if (value !== undefined) values.set(name, String(value));

    const attempt = async (rejected: boolean) => {
      const { headers } = await credentials(rejected);
      const address = new URLSearchParams();
      if (method === 'GET') values.forEach((value, name) => address.set(name, value));
      return send(`https://api.trello.com/1${path}?${address}`, {
        method,
        headers: method === 'GET' ? headers : { ...headers, 'Content-Type': 'application/x-www-form-urlencoded' },
        body: method === 'GET' ? undefined : values.toString(),
      });
    };

    let answer = await attempt(false);
    // Nothing was done, so asking again is safe.
    if (answer.status === 401) answer = await attempt(true);
    if (!answer.ok) throw new Refused(answer.status, answer.text);
    try {
      return JSON.parse(answer.text) as T;
    } catch {
      throw new Unreachable('Unexpected answer from Trello');
    }
  }

  return {
    get: <T>(path: string, params?: Params) => request<T>('GET', path, params),
    post: <T>(path: string, params?: Params) => request<T>('POST', path, params),
    put: <T>(path: string, params?: Params) => request<T>('PUT', path, params),
    delete: <T>(path: string) => request<T>('DELETE', path),
  };
}
