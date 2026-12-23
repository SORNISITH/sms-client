import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { randomInt, randomUUID } from 'node:crypto';
import { COUNTRIES, SERVICES, calcPrice, calcStock, type CountryInfo, type ServiceInfo } from './catalog';
import { DEFAULT_SETTINGS, getSettingsMeta, settingsSchema, type SettingMeta, type Settings } from './settings';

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

export interface LogEntry {
  id: string;
  ts: number;
  level: LogLevel;
  message: string;
}

interface PersistedData {
  balance: number;
  numbers: TempNumber[];
  messages: SmsMessage[];
  settings: Settings;
  logs: LogEntry[];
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
  services: Array<ServiceInfo & { prices: Record<string, number>; stocks: Record<string, number> }>;
  countries: CountryInfo[];
  settings: Settings;
  settingsMeta: SettingMeta[];
  logs: LogEntry[];
}

const MAX_LOGS = 200;
const INITIAL_MOCK_BALANCE = 25.0;

export function extractOtp(text: string): string | null {
  if (!text) return null;
  // Match Google-style G-123456, dashed 123-456, or standalone 4-8 digit codes.
  const dashed = text.match(/\b(\d{3})-(\d{3})\b/);
  if (dashed) return `${dashed[1]}${dashed[2]}`;
  const prefixed = text.match(/\b[A-Z]-(\d{4,8})\b/);
  if (prefixed) return prefixed[1];
  const plain = text.match(/\b(\d{4,8})\b/);
  return plain ? plain[1] : null;
}

export function parseSmsActivateNumberResponse(body: string): { externalId: string; phone: string } {
  const trimmed = body.trim();
  if (trimmed.startsWith('ACCESS_NUMBER:')) {
    const parts = trimmed.split(':');
    if (parts.length >= 3 && parts[1] && parts[2]) {
      const rawPhone = parts[2].trim();
      return {
        externalId: parts[1].trim(),
        phone: rawPhone.startsWith('+') ? rawPhone : `+${rawPhone}`,
      };
    }
  }
  throw new Error(`Provider rejected number request: ${trimmed || 'empty response'}`);
}

export function parseSmsActivateStatusResponse(body: string): { state: 'waiting' | 'code' | 'cancelled'; text: string | null } {
  const trimmed = body.trim();
  if (trimmed === 'STATUS_WAIT_CODE' || trimmed === 'STATUS_WAIT_RESEND') {
    return { state: 'waiting', text: null };
  }
  if (trimmed === 'STATUS_CANCEL') {
    return { state: 'cancelled', text: null };
  }
  if (trimmed.startsWith('STATUS_OK:')) {
    return { state: 'code', text: trimmed.slice('STATUS_OK:'.length).trim() };
  }
  return { state: 'waiting', text: null };
}

function generateMockPhone(country: CountryInfo): string {
  const area = country.areaCodes[randomInt(country.areaCodes.length)] ?? '555';
  let local = '';
  for (let i = 0; i < country.localDigits; i++) {
    local += String(randomInt(10));
  }
  return `${country.dial}${area}${local}`;
}

function generateMockOtp(): string {
  return String(randomInt(100000, 1000000));
}

function isSameLocalDay(a: number, b: number): boolean {
  const da = new Date(a);
  const db = new Date(b);
  return da.getFullYear() === db.getFullYear() && da.getMonth() === db.getMonth() && da.getDate() === db.getDate();
}

function buildSeedData(): PersistedData {
  const now = Date.now();
  const tg = SERVICES[0]!;
  const us = COUNTRIES[0]!;
  const ds = SERVICES[2]!;
  const gb = COUNTRIES[1]!;

  const n1Id = randomUUID();
  const n2Id = randomUUID();
  const c1 = '482910';
  const c2 = '739104';

  const numbers: TempNumber[] = [
    {
      id: n2Id,
      externalId: 'mock-1002',
      phone: `${gb.dial}7700900412`,
      service: ds.code,
      serviceName: ds.name,
      country: gb.code,
      countryName: gb.name,
      price: calcPrice(ds, gb),
      status: 'received',
      code: c2,
      smsCount: 1,
      createdAt: now - 3 * 60_000,
      expiresAt: now + 17 * 60_000,
      closedAt: null,
      mockDeliverAt: null,
      provider: 'mock',
    },
    {
      id: n1Id,
      externalId: 'mock-1001',
      phone: `${us.dial}4155550192`,
      service: tg.code,
      serviceName: tg.name,
      country: us.code,
      countryName: us.name,
      price: calcPrice(tg, us),
      status: 'completed',
      code: c1,
      smsCount: 1,
      createdAt: now - 42 * 60_000,
      expiresAt: now - 22 * 60_000,
      closedAt: now - 40 * 60_000,
      mockDeliverAt: null,
      provider: 'mock',
    },
  ];

  const messages: SmsMessage[] = [
    {
      id: randomUUID(),
      numberId: n2Id,
      phone: `${gb.dial}7700900412`,
      service: ds.code,
      serviceName: ds.name,
      sender: ds.sender,
      text: ds.smsTemplate(c2),
      code: c2,
      receivedAt: now - 2 * 60_000,
      provider: 'mock',
    },
    {
      id: randomUUID(),
      numberId: n1Id,
      phone: `${us.dial}4155550192`,
      service: tg.code,
      serviceName: tg.name,
      sender: tg.sender,
      text: tg.smsTemplate(c1),
      code: c1,
      receivedAt: now - 41 * 60_000,
      provider: 'mock',
    },
  ];

  return {
    balance: Math.round((INITIAL_MOCK_BALANCE - calcPrice(tg, us) - calcPrice(ds, gb)) * 100) / 100,
    numbers,
    messages,
    settings: { ...DEFAULT_SETTINGS },
    logs: [
      { id: randomUUID(), ts: now - 42 * 60_000, level: 'info', message: 'Sandbox initialized with sample Telegram and Discord activations.' },
      { id: randomUUID(), ts: now - 2 * 60_000, level: 'info', message: `SMS received for ${gb.dial}7700900412 (Discord): code ${c2}` },
    ],
  };
}

export interface StoreOptions {
  dataFile?: string | null;
  provider?: ProviderMode;
  apiUrl?: string;
  apiKey?: string;
}

export class CreaterStore {
  private data: PersistedData;
  private dataFile: string | null;
  private providerMode: ProviderMode;
  private apiUrl: string;
  private apiKey: string;
  private liveBalance: number | null = null;
  private providerWarning: string | null = null;
  private listeners = new Set<(state: AppState) => void>();
  private polling = false;

  constructor(opts: StoreOptions = {}) {
    this.dataFile = opts.dataFile === undefined ? join(process.cwd(), 'data', 'state.json') : opts.dataFile;
    const requested = opts.provider ?? (process.env.SMS_PROVIDER === 'sms-activate' ? 'sms-activate' : 'mock');
    this.apiUrl = (opts.apiUrl ?? process.env.SMS_API_URL ?? 'https://api.sms-activate.ae/stubs/handler_api.php').trim();
    this.apiKey = (opts.apiKey ?? process.env.SMS_API_KEY ?? '').trim();

    if (requested === 'sms-activate' && (!this.apiKey || !this.apiUrl)) {
      this.providerMode = 'mock';
      this.providerWarning = 'SMS_PROVIDER=sms-activate is set, but SMS_API_KEY or SMS_API_URL is missing. Running in mock sandbox mode.';
    } else {
      this.providerMode = requested;
      this.providerWarning = null;
    }

    this.data = this.load();
    if (this.providerWarning) {
      this.log('warn', this.providerWarning);
    }
  }

  private load(): PersistedData {
    if (this.dataFile && existsSync(this.dataFile)) {
      try {
        const parsed = JSON.parse(readFileSync(this.dataFile, 'utf8')) as Partial<PersistedData>;
        const settings = settingsSchema.safeParse(parsed.settings ?? {});
        return {
          balance: typeof parsed.balance === 'number' ? parsed.balance : INITIAL_MOCK_BALANCE,
          numbers: Array.isArray(parsed.numbers) ? parsed.numbers : [],
          messages: Array.isArray(parsed.messages) ? parsed.messages : [],
          settings: settings.success ? settings.data : { ...DEFAULT_SETTINGS },
          logs: Array.isArray(parsed.logs) ? parsed.logs.slice(0, MAX_LOGS) : [],
        };
      } catch {
        // Corrupted local store should not prevent startup; start clean with seed data.
        return buildSeedData();
      }
    }
    const seed = buildSeedData();
    this.persist(seed);
    return seed;
  }

  private persist(target: PersistedData = this.data): void {
    if (!this.dataFile) return;
    try {
      const dir = dirname(this.dataFile);
      if (!existsSync(dir)) mkdirSync(dir, { recursive: true });
      writeFileSync(this.dataFile, JSON.stringify(target, null, 2));
    } catch (err) {
      console.error('Failed to persist state:', err);
    }
  }

  private log(level: LogLevel, message: string): void {
    this.data.logs.unshift({ id: randomUUID(), ts: Date.now(), level, message });
    if (this.data.logs.length > MAX_LOGS) {
      this.data.logs.length = MAX_LOGS;
    }
  }

  subscribe(fn: (state: AppState) => void): () => void {
    this.listeners.add(fn);
    return () => this.listeners.delete(fn);
  }

  emit(): void {
    const snap = this.getState();
    for (const fn of this.listeners) {
      fn(snap);
    }
  }

  private getService(code: string): ServiceInfo {
    const s = SERVICES.find((item) => item.code === code);
    if (!s) throw new Error(`Unknown service code: ${code}`);
    return s;
  }

  private getCountry(code: string): CountryInfo {
    const c = COUNTRIES.find((item) => item.code === code);
    if (!c) throw new Error(`Unknown country code: ${code}`);
    return c;
  }

  private async callSmsActivate(params: Record<string, string>): Promise<string> {
    const url = new URL(this.apiUrl);
    url.searchParams.set('api_key', this.apiKey);
    for (const [k, v] of Object.entries(params)) {
      url.searchParams.set(k, v);
    }
    const res = await fetch(url.toString(), { signal: AbortSignal.timeout(10_000) });
    if (!res.ok) {
      throw new Error(`Provider HTTP ${res.status}: ${res.statusText}`);
    }
    return await res.text();
  }

  async refreshLiveBalance(): Promise<void> {
    if (this.providerMode !== 'sms-activate') return;
    try {
      const text = await this.callSmsActivate({ action: 'getBalance' });
      if (text.trim().startsWith('ACCESS_BALANCE:')) {
        const val = Number(text.trim().split(':')[1]);
        if (Number.isFinite(val)) {
          this.liveBalance = val;
          this.providerWarning = null;
        }
      } else {
        this.providerWarning = `Provider balance error: ${text.trim()}`;
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      this.providerWarning = msg;
      this.log('error', `Balance refresh failed: ${msg}`);
    }
  }

  getState(): AppState {
    const now = Date.now();
    const active = this.data.numbers.filter((n) => n.status === 'waiting' || n.status === 'received').length;
    const waiting = this.data.numbers.filter((n) => n.status === 'waiting').length;
    const completed = this.data.numbers.filter((n) => n.status === 'completed').length;
    const cancelled = this.data.numbers.filter((n) => n.status === 'cancelled').length;
    const expired = this.data.numbers.filter((n) => n.status === 'expired').length;
    const smsToday = this.data.messages.filter((m) => isSameLocalDay(m.receivedAt, now)).length;
    const spentToday = Math.round(
      this.data.numbers
        .filter((n) => isSameLocalDay(n.createdAt, now) && n.status !== 'cancelled' && n.status !== 'expired')
        .reduce((sum, n) => sum + n.price, 0) * 100
    ) / 100;

    return {
      updatedAt: now,
      provider: {
        mode: this.providerMode,
        configured: this.providerMode === 'mock' || Boolean(this.apiKey && this.apiUrl),
        apiUrl: this.providerMode === 'sms-activate' ? this.apiUrl : 'mock://local-sandbox',
        apiKeySet: Boolean(this.apiKey),
        warning: this.providerWarning,
      },
      balance: this.providerMode === 'mock' ? this.data.balance : this.liveBalance,
      summary: { active, waiting, smsToday, completed, cancelled, expired, spentToday },
      numbers: [...this.data.numbers].sort((a, b) => b.createdAt - a.createdAt),
      messages: [...this.data.messages].sort((a, b) => b.receivedAt - a.receivedAt),
      services: SERVICES.map((s) => ({
        ...s,
        prices: Object.fromEntries(COUNTRIES.map((c) => [c.code, calcPrice(s, c)])),
        stocks: Object.fromEntries(COUNTRIES.map((c) => [c.code, calcStock(s, c)])),
      })),
      countries: COUNTRIES,
      settings: this.data.settings,
      settingsMeta: getSettingsMeta(),
      logs: this.data.logs.slice(0, 100),
    };
  }

  async requestNumber(serviceCode: string, countryCode: string): Promise<TempNumber> {
    const service = this.getService(serviceCode);
    const country = this.getCountry(countryCode);
    const activeCount = this.data.numbers.filter((n) => n.status === 'waiting' || n.status === 'received').length;

    if (activeCount >= this.data.settings.maxActiveNumbers) {
      throw new Error(`Active number limit reached (${this.data.settings.maxActiveNumbers}). Finish or cancel one first.`);
    }

    const price = calcPrice(service, country);
    const now = Date.now();
    const ttlMs = this.data.settings.ttlMinutes * 60_000;

    let externalId: string;
    let phone: string;
    let mockDeliverAt: number | null = null;

    if (this.providerMode === 'sms-activate') {
      const body = await this.callSmsActivate({
        action: 'getNumber',
        service: service.code,
        country: country.apiCode,
      });
      const parsed = parseSmsActivateNumberResponse(body);
      externalId = parsed.externalId;
      phone = parsed.phone;
      await this.refreshLiveBalance();
    } else {
      if (this.data.balance < price) {
        throw new Error(`Insufficient mock balance ($${this.data.balance.toFixed(2)} < $${price.toFixed(2)}). Reset sandbox in History or Settings.`);
      }
      this.data.balance = Math.round((this.data.balance - price) * 100) / 100;
      externalId = `mock-${now.toString(36)}-${randomInt(100, 999)}`;
      phone = generateMockPhone(country);
      mockDeliverAt = now + this.data.settings.mockSmsDelaySec * 1000;
    }

    const entry: TempNumber = {
      id: randomUUID(),
      externalId,
      phone,
      service: service.code,
      serviceName: service.name,
      country: country.code,
      countryName: country.name,
      price,
      status: 'waiting',
      code: null,
      smsCount: 0,
      createdAt: now,
      expiresAt: now + ttlMs,
      closedAt: null,
      mockDeliverAt,
      provider: this.providerMode,
    };

    this.data.numbers.unshift(entry);
    this.log('info', `Requested ${service.name} (${country.name}) number ${phone} [${this.providerMode}]`);
    this.persist();
    this.emit();
    return entry;
  }

  deliverMockSms(numberId: string): SmsMessage {
    const num = this.data.numbers.find((n) => n.id === numberId);
    if (!num) throw new Error('Number not found.');
    if (num.provider !== 'mock') throw new Error('Manual test SMS is only available in mock sandbox mode.');
    if (num.status === 'cancelled' || num.status === 'expired' || num.status === 'completed') {
      throw new Error(`Cannot receive SMS when status is ${num.status}.`);
    }

    const service = this.getService(num.service);
    const code = generateMockOtp();
    const text = service.smsTemplate(code);
    return this.recordSms(num, service.sender, text);
  }

  private recordSms(num: TempNumber, sender: string, text: string): SmsMessage {
    const code = extractOtp(text);
    const msg: SmsMessage = {
      id: randomUUID(),
      numberId: num.id,
      phone: num.phone,
      service: num.service,
      serviceName: num.serviceName,
      sender,
      text,
      code,
      receivedAt: Date.now(),
      provider: num.provider,
    };

    num.code = code ?? num.code;
    num.smsCount += 1;
    num.status = 'received';
    num.mockDeliverAt = null;
    this.data.messages.unshift(msg);
    this.log('info', `SMS received for ${num.phone} (${num.serviceName})${code ? `: code ${code}` : ''}`);
    this.persist();
    this.emit();
    return msg;
  }

  async cancelNumber(numberId: string): Promise<TempNumber> {
    const num = this.data.numbers.find((n) => n.id === numberId);
    if (!num) throw new Error('Number not found.');
    if (num.status !== 'waiting' && num.status !== 'received') {
      throw new Error(`Cannot cancel a ${num.status} number.`);
    }

    if (num.provider === 'sms-activate') {
      await this.callSmsActivate({ action: 'setStatus', id: num.externalId, status: '8' });
      await this.refreshLiveBalance();
    } else if (num.smsCount === 0) {
      this.data.balance = Math.round((this.data.balance + num.price) * 100) / 100;
    }

    num.status = 'cancelled';
    num.closedAt = Date.now();
    num.mockDeliverAt = null;
    this.log('warn', `Cancelled ${num.phone} (${num.serviceName})${num.provider === 'mock' && num.smsCount === 0 ? ', refunded' : ''}.`);
    this.persist();
    this.emit();
    return num;
  }

  async completeNumber(numberId: string): Promise<TempNumber> {
    const num = this.data.numbers.find((n) => n.id === numberId);
    if (!num) throw new Error('Number not found.');
    if (num.status !== 'waiting' && num.status !== 'received') {
      throw new Error(`Cannot mark a ${num.status} number as done.`);
    }

    if (num.provider === 'sms-activate') {
      await this.callSmsActivate({ action: 'setStatus', id: num.externalId, status: '6' });
    }

    num.status = 'completed';
    num.closedAt = Date.now();
    num.mockDeliverAt = null;
    this.log('info', `Completed ${num.phone} (${num.serviceName}).`);
    this.persist();
    this.emit();
    return num;
  }

  deleteRecord(numberId: string): void {
    const idx = this.data.numbers.findIndex((n) => n.id === numberId);
    if (idx === -1) throw new Error('Number not found.');
    const num = this.data.numbers[idx]!;
    if (num.status === 'waiting' || num.status === 'received') {
      throw new Error('Cancel or complete an active number before removing it.');
    }
    this.data.numbers.splice(idx, 1);
    this.data.messages = this.data.messages.filter((m) => m.numberId !== numberId);
    this.log('debug', `Removed record ${num.phone} (${num.serviceName}).`);
    this.persist();
    this.emit();
  }

  updateSettings(patch: unknown): Settings {
    const parsed = settingsSchema.safeParse({ ...this.data.settings, ...(typeof patch === 'object' && patch ? patch : {}) });
    if (!parsed.success) {
      const msg = parsed.error.issues.map((i) => `${i.path.join('.')}: ${i.message}`).join('; ');
      throw new Error(`Invalid settings: ${msg}`);
    }
    this.getService(parsed.data.defaultService);
    this.getCountry(parsed.data.defaultCountry);
    this.data.settings = parsed.data;
    this.log('info', 'Settings updated.');
    this.persist();
    this.emit();
    return parsed.data;
  }

  resetHistory(): void {
    const activeIds = new Set(
      this.data.numbers.filter((n) => n.status === 'waiting' || n.status === 'received').map((n) => n.id)
    );
    this.data.numbers = this.data.numbers.filter((n) => activeIds.has(n.id));
    this.data.messages = this.data.messages.filter((m) => activeIds.has(m.numberId));
    if (this.providerMode === 'mock') {
      this.data.balance = INITIAL_MOCK_BALANCE;
    }
    this.log('warn', 'Closed history cleared and mock balance reset to $25.00.');
    this.persist();
    this.emit();
  }

  exportCsv(): string {
    const esc = (v: string | number | null) => {
      if (v === null || v === undefined) return '';
      const s = String(v);
      return /[",\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
    };
    const header = ['id', 'phone', 'service', 'country', 'status', 'code', 'price', 'sms_count', 'created_at', 'closed_at', 'provider'];
    const rows = this.data.numbers.map((n) => [
      n.id,
      n.phone,
      n.serviceName,
      n.countryName,
      n.status,
      n.code,
      n.price.toFixed(2),
      n.smsCount,
      new Date(n.createdAt).toISOString(),
      n.closedAt ? new Date(n.closedAt).toISOString() : '',
      n.provider,
    ].map(esc).join(','));
    return [header.join(','), ...rows].join('\n');
  }

  async tick(now: number = Date.now()): Promise<boolean> {
    if (this.polling) return false;
    this.polling = true;
    let changed = false;

    try {
      const retainCutoff = now - this.data.settings.retainHistoryDays * 86_400_000;
      const beforeCount = this.data.numbers.length;
      this.data.numbers = this.data.numbers.filter((n) => !n.closedAt || n.closedAt >= retainCutoff);
      if (this.data.numbers.length !== beforeCount) changed = true;

      for (const num of this.data.numbers) {
        if ((num.status === 'waiting' || num.status === 'received') && now >= num.expiresAt) {
          if (num.provider === 'mock' && num.smsCount === 0) {
            this.data.balance = Math.round((this.data.balance + num.price) * 100) / 100;
          }
          num.status = num.smsCount > 0 ? 'completed' : 'expired';
          num.closedAt = now;
          num.mockDeliverAt = null;
          this.log('warn', `${num.phone} (${num.serviceName}) ${num.status} after TTL.`);
          changed = true;
          continue;
        }

        if (num.status === 'waiting' && num.provider === 'mock' && num.mockDeliverAt && now >= num.mockDeliverAt) {
          this.deliverMockSms(num.id);
          changed = true;
          continue;
        }

        if (num.status === 'waiting' && num.provider === 'sms-activate') {
          try {
            const body = await this.callSmsActivate({ action: 'getStatus', id: num.externalId });
            const parsed = parseSmsActivateStatusResponse(body);
            if (parsed.state === 'code' && parsed.text) {
              const service = SERVICES.find((s) => s.code === num.service);
              this.recordSms(num, service?.sender ?? num.serviceName, parsed.text);
              changed = true;
            } else if (parsed.state === 'cancelled') {
              num.status = 'cancelled';
              num.closedAt = now;
              this.log('warn', `Provider cancelled ${num.phone} (${num.serviceName}).`);
              changed = true;
            }
          } catch (err) {
            const msg = err instanceof Error ? err.message : String(err);
            this.log('error', `Status poll failed for ${num.phone}: ${msg}`);
          }
        }
      }

      if (changed) {
        this.persist();
        this.emit();
      }
    } finally {
      this.polling = false;
    }

    return changed;
  }
}
