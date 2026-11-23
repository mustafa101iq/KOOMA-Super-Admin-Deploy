/** Backend-authenticated response contracts. The access token stays in memory only; the refresh
 * token is persisted solely by core/auth/tokenStore (localStorage with "تذكرني", otherwise sessionStorage). */
export type {PlatformLoginSuccess as LoginResponse,PlatformUser as AuthUserResponse} from '../../../core/api/api.types';
