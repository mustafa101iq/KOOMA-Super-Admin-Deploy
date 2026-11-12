import type {PlatformLoginSuccess} from '../api/api.types';
export type Session = PlatformLoginSuccess & {expiresAt:number; scope:string};
export const sessionExpiredEvent='kooma-session-expired';
