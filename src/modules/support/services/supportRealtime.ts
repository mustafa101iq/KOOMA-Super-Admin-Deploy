import {normalizeMessageEvent, type TicketMessageEvent} from '../models/ticket.normalize';

/**
 * Support-tickets realtime over SignalR (hub: {origin}/hubs/support-tickets).
 * Client → server: JoinTicket(ticketId), LeaveTicket(ticketId).
 * Server → client: "support.message.created".
 * The hub does NOT replay missed messages, so after every reconnect we re-join AND ask
 * the caller to re-fetch the open ticket. Any hub failure degrades to plain REST.
 */
export const MESSAGE_EVENT = 'support.message.created';
export type RealtimeState = 'idle' | 'connecting' | 'connected' | 'reconnecting' | 'disconnected';

/** The subset of @microsoft/signalr's HubConnection we use (a fake implements it in tests). */
export interface HubConnectionLike {
  start(): Promise<void>;
  stop(): Promise<void>;
  invoke(method: string, ...args: unknown[]): Promise<unknown>;
  on(event: string, handler: (payload: unknown) => void): void;
  off(event: string, handler?: (payload: unknown) => void): void;
  onreconnecting(cb: () => void): void;
  onreconnected(cb: () => void): void;
  onclose(cb: () => void): void;
}

export interface SupportRealtimeOptions {
  connect: () => Promise<HubConnectionLike>;
  onMessage: (event: TicketMessageEvent) => void;
  onState: (state: RealtimeState) => void;
  /** Called after a reconnect for the watched ticket: re-fetch it (missed messages are not replayed). */
  onResync: (ticketId: string) => void;
}

export function createSupportRealtime(opts: SupportRealtimeOptions) {
  let connection: HubConnectionLike | null = null;
  let starting: Promise<HubConnectionLike | null> | null = null;
  let current: string | null = null;
  let joined: string | null = null;
  let disposed = false;
  // Join/Leave calls are serialized so they reach the hub in the order they were requested.
  let queue: Promise<void> = Promise.resolve();
  const enqueue = (job: () => Promise<void>) => { queue = queue.then(job, job).catch(() => { /* degrade silently */ }); return queue; };

  const handler = (payload: unknown) => {
    const event = normalizeMessageEvent(payload);
    if (!event || !current || event.ticketId !== current) return;
    opts.onMessage(event);
  };

  function ensure(): Promise<HubConnectionLike | null> {
    if (connection) return Promise.resolve(connection);
    if (starting) return starting;
    opts.onState('connecting');
    starting = (async () => {
      try {
        const c = await opts.connect();
        c.on(MESSAGE_EVENT, handler);
        c.onreconnecting(() => { if (!disposed) { joined = null; opts.onState('reconnecting'); } });
        c.onreconnected(() => {
          if (disposed) return;
          opts.onState('connected');
          const id = current;
          if (id) enqueue(async () => { await c.invoke('JoinTicket', id); joined = id; opts.onResync(id); });
        });
        c.onclose(() => { if (!disposed) { joined = null; connection = null; opts.onState('disconnected'); } });
        await c.start();
        if (disposed) { await c.stop().catch(() => {}); return null; }
        connection = c; opts.onState('connected');
        return c;
      } catch {
        if (!disposed) opts.onState('disconnected');
        return null;
      } finally { starting = null; }
    })();
    return starting;
  }

  return {
    /** Watch one ticket (or none). Leaves the previous ticket first. */
    watch(ticketId: string | null): Promise<void> {
      current = ticketId;
      return enqueue(async () => {
        const c = ticketId || joined ? await ensure() : connection;
        if (!c) return;
        if (joined && joined !== ticketId) { const old = joined; joined = null; await c.invoke('LeaveTicket', old); }
        if (ticketId && current === ticketId && joined !== ticketId) { await c.invoke('JoinTicket', ticketId); joined = ticketId; }
      });
    },
    async dispose() {
      const c = connection, old = joined;
      current = null;
      await enqueue(async () => { if (c && old) await c.invoke('LeaveTicket', old); });
      disposed = true; joined = null; connection = null;
      if (c) { c.off(MESSAGE_EVENT, handler); await c.stop().catch(() => {}); }
    },
    get joinedTicket() { return joined; },
  };
}
