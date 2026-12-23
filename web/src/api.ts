import { useEffect, useState } from 'preact/hooks';

export type NumberStatus = 'waiting' | 'received' | 'completed' | 'cancelled' | 'expired';
export type ProviderMode = 'mock' | 'sms-activate';
export type LogLevel = 'info' | 'warn' | 'error' | 'debug';

export interface TempNumber {
  id: string;
  externalId: string;
  phone: string;
  service: string;
  serviceName: string;
  country: string;
  countryName: string;
  price: number;
  status: NumberStatus;
  code: string | null;
  smsCount: number;
  createdAt: number;
  expiresAt: number;
  closedAt: number | null;
  mockDeliverAt: number | null;
  provider: ProviderMode;
}

export interface SmsMessage {
  id: string;
  numberId: string;
  phone: string;
  service: string;
  serviceName: string;
  sender: string;
  text: string;
  code: string | null;
  receivedAt: number;
  provider: ProviderMode;
}

export interface ServiceInfo {
  code: string;
  name: string;
  basePrice: number;
  successRate: number;
  sender: string;
  prices: Record<string, number>;
  stocks: Record<string, number>;
}

export interface CountryInfo {
  code: string;
  apiCode: string;
  name: string;
  dial: string;
  priceMultiplier: number;
}

export interface SettingMeta {
  key: string;
  type: 'string' | 'number' | 'boolean';
  defaultValue: string | number | boolean;
  description: string;
  min?: number;
  max?: number;
}

export interface LogEntry {
  id: string;
  ts: number;
  level: LogLevel;
  message: string;
}

export interface AppState {
  updatedAt: number;
  provider: {
    mode: ProviderMode;
    configured: boolean;
    apiUrl: string;
    apiKeySet: boolean;
    warning: string | null;
  };
  balance: number | null;
  summary: {
    active: number;
    waiting: number;
    smsToday: number;
    completed: number;
    cancelled: number;
    expired: number;
    spentToday: number;
  };
  numbers: TempNumber[];
  messages: SmsMessage[];
  services: ServiceInfo[];
  countries: CountryInfo[];
  settings: Record<string, string | number | boolean>;
  settingsMeta: SettingMeta[];
  logs: LogEntry[];
}

export interface ToastItem {
  id: number;
  text: string;
  kind: 'ok' | 'err';
}

interface StoreSnapshot {
  state: AppState | null;
  connected: boolean;
  error: string | null;
  toasts: ToastItem[];
  busy: boolean;
  route: string;
  search: string;
}

let toastSeq = 1;
let busyCount = 0;
let spinnerTimer: number | null = null;
let es: EventSource | null = null;
let reconnectTimer: number | null = null;
let started = false;

const listeners = new Set<() => void>();

const snap: StoreSnapshot = {
  state: null,
  connected: false,
  error: null,
  toasts: [],
  busy: false,
  route: window.location.pathname || '/',
  search: window.location.search || '',
};

function notify(): void {
  for (const fn of listeners) fn();
}

export function pushToast(text: string, kind: 'ok' | 'err' = 'ok'): void {
  const id = toastSeq++;
  snap.toasts = [...snap.toasts, { id, text, kind }];
  notify();
  const ttl = kind === 'ok' ? 3000 : 8000;
  window.setTimeout(() => {
    snap.toasts = snap.toasts.filter((t) => t.id !== id);
    notify();
  }, ttl);
}

function beginBusy(): void {
  busyCount++;
  if (busyCount === 1 && spinnerTimer === null) {
    spinnerTimer = window.setTimeout(() => {
      if (busyCount > 0) {
        snap.busy = true;
        notify();
      }
    }, 200);
  }
}

function endBusy(): void {
  busyCount = Math.max(0, busyCount - 1);
  if (busyCount === 0) {
    if (spinnerTimer !== null) {
      window.clearTimeout(spinnerTimer);
      spinnerTimer = null;
    }
    if (snap.busy) {
      snap.busy = false;
      notify();
    }
  }
}

export async function api<T = { state?: AppState }>(
  path: string,
  init?: RequestInit,
  okMessage?: string
): Promise<T> {
  beginBusy();
  try {
    const res = await fetch(path, {
      ...init,
      headers: {
        'Content-Type': 'application/json',
        ...(init?.headers ?? {}),
      },
    });
    const data = (await res.json().catch(() => ({}))) as T & { error?: string; state?: AppState };
    if (!res.ok) {
      const msg = data.error || `Request failed (${res.status}).`;
      pushToast(msg, 'err');
      throw new Error(msg);
    }
    if (data.state) {
      snap.state = data.state;
      snap.error = null;
      notify();
    }
    if (okMessage) pushToast(okMessage, 'ok');
    return data;
  } catch (err) {
    if (!(err instanceof Error && snap.toasts.some((t) => t.text === err.message))) {
      pushToast(err instanceof Error ? err.message : 'Network error.', 'err');
    }
    throw err;
  } finally {
    endBusy();
  }
}

export function navigate(to: string, replace = false): void {
  if (replace) {
    window.history.replaceState(null, '', to);
  } else {
    window.history.pushState(null, '', to);
  }
  snap.route = window.location.pathname || '/';
  snap.search = window.location.search || '';
  notify();
}

export function setQueryParams(updates: Record<string, string | null>): void {
  const params = new URLSearchParams(window.location.search);
  for (const [k, v] of Object.entries(updates)) {
    if (v === null || v === '') params.delete(k);
    else params.set(k, v);
  }
  const qs = params.toString();
  navigate(`${window.location.pathname}${qs ? `?${qs}` : ''}`, true);
}

function closeStream(): void {
  if (reconnectTimer !== null) {
    window.clearTimeout(reconnectTimer);
    reconnectTimer = null;
  }
  if (es) {
    es.close();
    es = null;
  }
}

function openStream(): void {
  if (document.hidden || es) return;
  es = new EventSource('/api/stream');
  es.addEventListener('state', (ev) => {
    try {
      const parsed = JSON.parse((ev as MessageEvent).data) as AppState;
      snap.state = parsed;
      snap.connected = true;
      snap.error = null;
      notify();
    } catch {
      snap.error = 'Malformed server stream payload.';
      notify();
    }
  });
  es.onerror = () => {
    snap.connected = false;
    snap.error = 'Connection to server lost. Retrying...';
    notify();
    closeStream();
    if (!document.hidden) {
      reconnectTimer = window.setTimeout(openStream, 2500);
    }
  };
}

export function startStore(): void {
  if (started) return;
  started = true;

  window.addEventListener('popstate', () => {
    snap.route = window.location.pathname || '/';
    snap.search = window.location.search || '';
    notify();
  });

  document.addEventListener('visibilitychange', () => {
    if (document.hidden) {
      closeStream();
    } else {
      openStream();
    }
  });

  // Load initial state immediately so the first screen renders together.
  beginBusy();
  fetch('/api/state')
    .then(async (res) => {
      if (!res.ok) throw new Error(`Server returned HTTP ${res.status}.`);
      const data = (await res.json()) as AppState;
      snap.state = data;
      snap.connected = true;
      snap.error = null;
      notify();
    })
    .catch((err) => {
      snap.connected = false;
      snap.error = err instanceof Error ? err.message : 'Unable to reach server.';
      notify();
    })
    .finally(() => {
      endBusy();
      openStream();
    });
}

export function useStore(): StoreSnapshot {
  const [, setTick] = useState(0);
  useEffect(() => {
    const fn = () => setTick((t) => t + 1);
    listeners.add(fn);
    return () => {
      listeners.delete(fn);
    };
  }, []);
  return snap;
}
