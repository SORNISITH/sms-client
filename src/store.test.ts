import { describe, expect, test } from 'bun:test';
import {
  CreaterStore,
  extractOtp,
  parseSmsActivateNumberResponse,
  parseSmsActivateStatusResponse,
} from './store';

describe('extractOtp', () => {
  test('extracts standard, dashed, and prefixed verification codes', () => {
    expect(extractOtp('Telegram code: 482910. Do not share.')).toBe('482910');
    expect(extractOtp('<#> Your WhatsApp code: 123-456.')).toBe('123456');
    expect(extractOtp('G-904321 is your Google verification code.')).toBe('904321');
    expect(extractOtp('No digits here')).toBeNull();
  });
});

describe('sms-activate parsers', () => {
  test('parses ACCESS_NUMBER and rejects errors', () => {
    expect(parseSmsActivateNumberResponse('ACCESS_NUMBER:99123:14155550100')).toEqual({
      externalId: '99123',
      phone: '+14155550100',
    });
    expect(() => parseSmsActivateNumberResponse('NO_NUMBERS')).toThrow('NO_NUMBERS');
  });

  test('parses status responses', () => {
    expect(parseSmsActivateStatusResponse('STATUS_WAIT_CODE')).toEqual({ state: 'waiting', text: null });
    expect(parseSmsActivateStatusResponse('STATUS_OK:Your code is 551122')).toEqual({
      state: 'code',
      text: 'Your code is 551122',
    });
    expect(parseSmsActivateStatusResponse('STATUS_CANCEL')).toEqual({ state: 'cancelled', text: null });
  });
});

describe('CreaterStore mock lifecycle', () => {
  test('requests number, refunds on unused cancel, delivers SMS, completes, and expires', async () => {
    const store = new CreaterStore({ dataFile: null, provider: 'mock' });
    const startBal = store.getState().balance!;

    // Request and cancel unused -> full refund
    const n1 = await store.requestNumber('tg', 'us');
    expect(n1.status).toBe('waiting');
    expect(store.getState().balance).toBeLessThan(startBal);
    await store.cancelNumber(n1.id);
    expect(store.getState().balance).toBeCloseTo(startBal, 2);

    // Request, deliver SMS, complete -> no refund
    const n2 = await store.requestNumber('ds', 'gb');
    const msg = store.deliverMockSms(n2.id);
    expect(msg.code).toMatch(/^\d{6}$/);
    const afterSms = store.getState().numbers.find((n) => n.id === n2.id)!;
    expect(afterSms.status).toBe('received');
    expect(afterSms.code).toBe(msg.code);
    await store.completeNumber(n2.id);
    expect(store.getState().numbers.find((n) => n.id === n2.id)!.status).toBe('completed');

    // Auto-deliver mock SMS and expire unused number via tick()
    const n3 = await store.requestNumber('wa', 'de');
    const delivered = await store.tick(n3.mockDeliverAt! + 10);
    expect(delivered).toBe(true);
    expect(store.getState().numbers.find((n) => n.id === n3.id)!.status).toBe('received');

    const n4 = await store.requestNumber('ig', 'nl');
    const balBeforeExpire = store.getState().balance!;
    await store.tick(n4.expiresAt + 10);
    expect(store.getState().numbers.find((n) => n.id === n4.id)!.status).toBe('expired');
    expect(store.getState().balance).toBeCloseTo(balBeforeExpire + n4.price, 2);

    // Settings validation
    expect(() => store.updateSettings({ ttlMinutes: 1 })).toThrow();
    const updated = store.updateSettings({ ttlMinutes: 15, defaultService: 'ds' });
    expect(updated.ttlMinutes).toBe(15);

    // CSV export includes header and rows
    const csv = store.exportCsv();
    expect(csv.startsWith('id,phone,service,country,status,code,price,sms_count,created_at,closed_at,provider\n')).toBe(true);
  });

  test('falls back to mock mode when sms-activate key is missing', () => {
    const store = new CreaterStore({ dataFile: null, provider: 'sms-activate', apiKey: '' });
    const state = store.getState();
    expect(state.provider.mode).toBe('mock');
    expect(state.provider.warning).toContain('SMS_API_KEY');
  });
});
