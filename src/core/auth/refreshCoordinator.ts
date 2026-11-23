/**
 * Refresh-token rotation safety.
 * The backend rotates the refresh token on every POST /auth/refresh: the old one is
 * invalid immediately. Two refreshes with the same token would log the user out, so:
 *  - single-flight inside a tab: concurrent callers share one in-flight refresh;
 *  - cross-tab: the refresh runs inside a Web Lock and RE-READS the stored token inside
 *    the lock, so a tab that waited uses the token the other tab just rotated.
 * Without Web Locks (old browsers) only the in-tab guarantee applies.
 */
export interface RefreshedTokens { access_token: string; refresh_token: string; expires_in: number }

export interface RefreshDeps {
  /** Reads the newest stored refresh token (inside the lock). */
  readToken: () => string | null;
  /** Persists the rotated refresh token. */
  writeToken: (token: string) => void;
  /** POST /auth/refresh. */
  refresh: (refreshToken: string) => Promise<RefreshedTokens>;
  /** Web Locks implementation (navigator.locks); injectable for tests. */
  locks?: { request: <T>(name: string, cb: () => Promise<T>) => Promise<T> } | null;
}

export const REFRESH_LOCK = 'kooma-platform-refresh';

export function createRefreshCoordinator(deps: RefreshDeps) {
  let inflight: Promise<RefreshedTokens> | null = null;
  const run = async (fallbackToken: string | null) => {
    const token = deps.readToken() ?? fallbackToken;
    if (!token) throw new Error('no_refresh_token');
    const tokens = await deps.refresh(token);
    if (!tokens?.access_token || !tokens?.refresh_token) throw new Error('invalid_refresh_response');
    deps.writeToken(tokens.refresh_token);
    return tokens;
  };
  return {
    /** Refreshes once even if called many times concurrently. */
    refresh(fallbackToken: string | null = null): Promise<RefreshedTokens> {
      if (inflight) return inflight;
      const locks = deps.locks;
      const job = locks ? locks.request(REFRESH_LOCK, () => run(fallbackToken)) : run(fallbackToken);
      inflight = job.finally(() => { inflight = null; });
      return inflight;
    },
    get pending() { return inflight !== null; },
  };
}

export const browserLocks = (): RefreshDeps['locks'] => {
  try {
    const l = (typeof navigator !== 'undefined' ? (navigator as Navigator & {locks?: LockManager}).locks : undefined);
    return l ? {request: <T,>(name: string, cb: () => Promise<T>) => l.request(name, cb) as Promise<T>} : null;
  } catch { return null; }
};
