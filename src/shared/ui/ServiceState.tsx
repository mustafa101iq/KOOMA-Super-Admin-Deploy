import {AlertTriangle, CloudOff, LockKeyhole, RefreshCcw} from 'lucide-react';
import type {ApiErrorView} from '../api/errors';

/** Honest service state box: unavailable (404), forbidden, or failure — never fake data. */
export function ServiceState({error, onRetry, busy}: {error: ApiErrorView; onRetry?: () => void; busy?: boolean}) {
  const Icon = error.kind === 'unavailable' ? CloudOff : error.kind === 'forbidden' ? LockKeyhole : AlertTriangle;
  return <div className={`kf-service-state${error.kind === 'unavailable' ? '' : ' is-error'}`} role={error.kind === 'unavailable' ? 'status' : 'alert'}>
    <strong><Icon size={17} aria-hidden="true"/> {error.title}</strong>
    <span>{error.message}</span>
    {onRetry && error.kind !== 'unavailable' && error.kind !== 'forbidden' && <div><button type="button" className="btn light small" disabled={busy} onClick={onRetry}><RefreshCcw size={14} aria-hidden="true"/> إعادة المحاولة</button></div>}
  </div>;
}
