import axios from 'axios';
import { useAuthStore } from '../store/useAuthStore';

const AUTH_EVENT_KEY = 'lumi:auth:session-event';
const REFRESH_TIMEOUT_MS = 15000;
const WAIT_FOR_SESSION_MS = 12000;

export type AuthSessionEvent =
  | {
      type: 'refresh-success';
      requestId: string;
      payload: { accessToken: string };
    }
  | {
      type: 'logout';
      requestId: string;
    };



// Remove old lock interfaces and logic
let broadcastChannel: BroadcastChannel | null = null;

const getBaseUrl = () => {
  return (import.meta.env.VITE_API_URL || '/api').replace(/\/$/, '');
};

const getRefreshUrl = () => `${getBaseUrl()}/auth/admin/refresh`;
const canUseBrowserApis = () => typeof window !== 'undefined';

const ensureBroadcastChannel = () => {
  if (!canUseBrowserApis() || typeof BroadcastChannel === 'undefined') {
    return null;
  }
  if (!broadcastChannel) {
    broadcastChannel = new BroadcastChannel('lumi-auth-session');
  }
  return broadcastChannel;
};

const emitSessionEvent = (event: AuthSessionEvent) => {
  if (!canUseBrowserApis()) return;

  window.dispatchEvent(
    new CustomEvent<AuthSessionEvent>(
      event.type === 'logout' ? 'auth:logout' : 'auth:refresh-success',
      { detail: event },
    ),
  );

  const channel = ensureBroadcastChannel();
  channel?.postMessage(event);

  localStorage.setItem(AUTH_EVENT_KEY, JSON.stringify({ ...event, ts: Date.now() }));
  localStorage.removeItem(AUTH_EVENT_KEY);
};

const readSessionEvent = (value: string): AuthSessionEvent | null => {
  try {
    const parsed = JSON.parse(value) as AuthSessionEvent & { ts?: number };
    if (parsed?.type === 'refresh-success' && parsed.requestId && parsed.payload) {
      return parsed;
    }
    if (parsed?.type === 'logout' && parsed.requestId) {
      return parsed;
    }
    return null;
  } catch {
    return null;
  }
};

export const subscribeToAuthSessionEvents = (
  handler: (event: AuthSessionEvent) => void,
) => {
  if (!canUseBrowserApis()) return () => undefined;

  const channel = ensureBroadcastChannel();

  const onMessage = (event: MessageEvent<AuthSessionEvent>) => {
    handler(event.data);
  };

  const onStorage = (event: StorageEvent) => {
    if (event.key !== AUTH_EVENT_KEY || !event.newValue) return;
    const parsed = readSessionEvent(event.newValue);
    if (parsed) handler(parsed);
  };

  channel?.addEventListener('message', onMessage as EventListener);
  window.addEventListener('storage', onStorage);

  return () => {
    channel?.removeEventListener('message', onMessage as EventListener);
    window.removeEventListener('storage', onStorage);
  };
};

export const broadcastAuthLogout = () => {
  emitSessionEvent({ type: 'logout', requestId: crypto.randomUUID?.() ?? `${Date.now()}` });
};

const broadcastAuthRefreshSuccess = (payload: { accessToken: string }, requestId: string) => {
  emitSessionEvent({ type: 'refresh-success', payload, requestId });
};

// Use a local promise to deduplicate calls within the same tab
let localRefreshPromise: Promise<{ accessToken: string }> | null = null;

export const refreshAuthSession = async (): Promise<{ accessToken: string }> => {
  if (!canUseBrowserApis()) {
    const response = await axios.post<{ accessToken: string }>(getRefreshUrl(), {}, {
      withCredentials: true,
      timeout: REFRESH_TIMEOUT_MS,
    });
    return response.data;
  }

  if (localRefreshPromise) return localRefreshPromise;

  localRefreshPromise = new Promise<{ accessToken: string }>((resolve, reject) => {
    const requestId = crypto.randomUUID?.() ?? `${Date.now()}`;
    let handled = false;

    // 1. Create a single continuous subscriber
    const unsubscribe = subscribeToAuthSessionEvents((event) => {
      if (handled) return;
      if (event.type === 'refresh-success') {
        handled = true;
        useAuthStore.getState().setAccessToken(event.payload.accessToken);
        resolve(event.payload);
        unsubscribe();
      }
      if (event.type === 'logout') {
        handled = true;
        reject(new Error('Authentication session ended in another tab'));
        unsubscribe();
      }
    });

    const runRefresh = async () => {
      try {
        const response = await axios.post<{ accessToken: string }>(getRefreshUrl(), {}, {
          withCredentials: true,
          timeout: REFRESH_TIMEOUT_MS,
        });
        
        const payload = response.data;
        if (!handled) {
          handled = true;
          if (payload.accessToken) {
            useAuthStore.getState().setAccessToken(payload.accessToken);
          }
          broadcastAuthRefreshSuccess(payload, requestId);
          resolve(payload);
          unsubscribe();
        }
      } catch (error) {
        if (!handled) {
          handled = true;
          reject(error);
          unsubscribe();
        }
      }
    };

    // 2. Use Web Locks API if available for true atomic cross-tab lock
    if (navigator.locks) {
      // Remove ifAvailable: true so that Web Locks API natively queues the requests!
      // If Tab A holds the lock and crashes, the browser releases the lock automatically,
      // and Tab B will seamlessly acquire it and run runRefresh().
      navigator.locks.request('lumi:auth:refresh-lock', async () => {
        // If the event listener already resolved this promise (e.g. Tab A succeeded and broadcasted),
        // handled will be true, and we just release the lock immediately without calling the API again.
        if (handled) return;

        // We got the lock! Execute the refresh.
        await runRefresh();
      }).catch((err) => {
        if (!handled) {
          handled = true;
          reject(err);
          unsubscribe();
        }
      });

      // Timeout as a last resort (e.g., if the backend hangs forever)
      setTimeout(() => {
        if (!handled) {
          handled = true;
          reject(new Error('Timed out waiting for refresh result'));
          unsubscribe();
        }
      }, WAIT_FOR_SESSION_MS);
    } else {
      // Fallback for browsers without Web Locks API
      // Since we just deduplicated locally and subscribed to events, we'll just run it.
      // In worst case (multiple tabs refreshing on Safari < 15.4), they all fire,
      // but only one RT is valid. The others will fail but the successful one will broadcast.
      runRefresh();
    }
  });

  return localRefreshPromise.finally(() => {
    localRefreshPromise = null;
  });
};
