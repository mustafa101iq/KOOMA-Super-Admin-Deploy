import type {HubConnectionLike} from '../../modules/support/services/supportRealtime';

/**
 * Hub URL: VITE_PLATFORM_HUB_URL (optional) or same-origin /hubs/support-tickets.
 * Note: the hub is NOT under /api/v1/platform. In development Vite proxies /hubs (ws: true).
 */
export const supportHubUrl = (): string =>
  ((import.meta as ImportMeta & {env?: Record<string, string | undefined>}).env?.VITE_PLATFORM_HUB_URL || '/hubs/support-tickets');

/**
 * Builds a SignalR connection. @microsoft/signalr is loaded lazily (own chunk) only when a
 * ticket is opened. accessTokenFactory always returns the CURRENT access token (it is sent
 * as ?access_token=), so token refreshes do not require reconnecting.
 */
export async function connectSupportHub(getAccessToken: () => string | null): Promise<HubConnectionLike> {
  const signalR = await import('@microsoft/signalr');
  const connection = new signalR.HubConnectionBuilder()
    .withUrl(supportHubUrl(), {accessTokenFactory: () => getAccessToken() ?? ''})
    .withAutomaticReconnect()
    .configureLogging(signalR.LogLevel.Warning)
    .build();
  return {
    start: () => connection.start(),
    stop: () => connection.stop(),
    invoke: (method, ...args) => connection.invoke(method, ...args),
    on: (event, handler) => connection.on(event, handler),
    off: (event, handler) => (handler ? connection.off(event, handler) : connection.off(event)),
    onreconnecting: cb => connection.onreconnecting(() => cb()),
    onreconnected: cb => connection.onreconnected(() => cb()),
    onclose: cb => connection.onclose(() => cb()),
  };
}
