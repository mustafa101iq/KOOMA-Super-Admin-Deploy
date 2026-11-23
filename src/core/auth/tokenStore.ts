/**
 * Refresh-token persistence ("تذكرني").
 * - The ACCESS token is never stored: it lives in memory only (React state).
 * - The REFRESH token is stored so a reload can restore the session:
 *     remember = true  → localStorage   (survives browser restarts; login sent remember_me: true)
 *     remember = false → sessionStorage (this tab only; login sent remember_me: false)
 * The backend rotates the refresh token on every refresh, so always store the newest one.
 * Every storage access is guarded: private mode / blocked storage must not break login.
 */
export const REFRESH_KEY = 'kooma.platform.refresh';

type StorageLike = Pick<Storage, 'getItem' | 'setItem' | 'removeItem'>;
const safe = (get: () => StorageLike | undefined): StorageLike | null => { try { return get() ?? null; } catch { return null; } };
const local = () => safe(() => (typeof window !== 'undefined' ? window.localStorage : undefined));
const session = () => safe(() => (typeof window !== 'undefined' ? window.sessionStorage : undefined));

export interface StoredRefresh { token: string; remember: boolean }

export function saveRefreshToken(token: string, remember: boolean): void {
  const target = remember ? local() : session(), other = remember ? session() : local();
  try { other?.removeItem(REFRESH_KEY); } catch { /* ignore */ }
  try { target?.setItem(REFRESH_KEY, token); } catch { /* storage full/blocked: session stays in memory only */ }
}

export function loadRefreshToken(): StoredRefresh | null {
  try { const t = session()?.getItem(REFRESH_KEY); if (t) return {token: t, remember: false}; } catch { /* ignore */ }
  try { const t = local()?.getItem(REFRESH_KEY); if (t) return {token: t, remember: true}; } catch { /* ignore */ }
  return null;
}

export function clearRefreshToken(): void {
  try { session()?.removeItem(REFRESH_KEY); } catch { /* ignore */ }
  try { local()?.removeItem(REFRESH_KEY); } catch { /* ignore */ }
}
