import { useEffect, useState } from 'preact/hooks';
import { api, navigate, type AppState, type TempNumber } from '../api';
import { CopyButton, fmtCountdown, fmtMoney, fmtTime, Panel, StatusBadge } from '../ui';

export function NumbersPage({ state, connected }: { state: AppState; connected: boolean }) {
  const [service, setService] = useState(String(state.settings.defaultService ?? 'tg'));
  const [country, setCountry] = useState(String(state.settings.defaultCountry ?? 'us'));
  const [now, setNow] = useState(Date.now());
  const [submitting, setSubmitting] = useState(false);

  // Local 1s tick only for countdown labels inside fixed-width cells.
  useEffect(() => {
    const t = window.setInterval(() => {
      if (!document.hidden) setNow(Date.now());
    }, 1000);
    return () => window.clearInterval(t);
  }, []);

  const selectedService = state.services.find((s) => s.code === service) ?? state.services[0];
  const selectedCountry = state.countries.find((c) => c.code === country) ?? state.countries[0];
  const estPrice = selectedService && selectedCountry ? selectedService.prices[selectedCountry.code] : null;
  const estStock = selectedService && selectedCountry ? selectedService.stocks[selectedCountry.code] : null;

  const activeNumbers = state.numbers.filter((n) => n.status === 'waiting' || n.status === 'received');
  const latestMessages = state.messages.slice(0, 20);
  const newestMsgId = state.settings.autoCopyHint ? latestMessages[0]?.id ?? null : null;

  const requestNew = async (e: Event) => {
    e.preventDefault();
    if (!connected || submitting) return;
    setSubmitting(true);
    try {
      await api(
        '/api/numbers',
        { method: 'POST', body: JSON.stringify({ service, country }) },
        `Assigned ${selectedService?.name ?? service} number`
      );
    } finally {
      setSubmitting(false);
    }
  };

  const act = async (n: TempNumber, action: 'simulate' | 'done' | 'cancel') => {
    if (action === 'cancel' && n.smsCount > 0) {
      if (!window.confirm(`Cancel ${n.phone} (${n.serviceName})?\nAn SMS was already received, so this activation will be closed without a refund.`)) {
        return;
      }
    }
    const labels = {
      simulate: `Test SMS delivered to ${n.phone}`,
      done: `Marked ${n.phone} done`,
      cancel: `Cancelled ${n.phone}`,
    };
    await api(`/api/numbers/${n.id}/${action}`, { method: 'POST' }, labels[action]);
  };

  return (
    <>
      <div class="toolbar">
        <h1>Numbers</h1>
        <form class="row" onSubmit={requestNew}>
          <label class="inline">
            Service
            <select
              class="sel-w"
              value={service}
              onChange={(e) => setService((e.target as HTMLSelectElement).value)}
              aria-label="Social platform service"
            >
              {state.services.map((s) => (
                <option key={s.code} value={s.code}>
                  {s.name}
                </option>
              ))}
            </select>
          </label>
          <label class="inline">
            Country
            <select
              class="sel-w"
              value={country}
              onChange={(e) => setCountry((e.target as HTMLSelectElement).value)}
              aria-label="Phone number country"
            >
              {state.countries.map((c) => (
                <option key={c.code} value={c.code}>
                  {c.name} ({c.dial})
                </option>
              ))}
            </select>
          </label>
          <span class="src">
            {fmtMoney(estPrice)} &middot; stock {estStock ?? '—'}
          </span>
          <button type="submit" class="primary" disabled={!connected || submitting}>
            ＋ Get number
          </button>
        </form>
      </div>

      <Panel
        title="Active numbers"
        src={state.provider.mode === 'mock' ? 'mock sandbox' : 'sms-activate provider'}
        right={<span class="src">{activeNumbers.length} / {String(state.settings.maxActiveNumbers)} open</span>}
        list
      >
        <table class="fixed">
          <colgroup>
            <col style="width:165px" />
            <col style="width:110px" />
            <col style="width:120px" />
            <col style="width:95px" />
            <col style="width:130px" />
            <col style="width:72px" />
            <col style="width:72px" />
            <col style="width:205px" />
          </colgroup>
          <thead>
            <tr>
              <th>Phone</th>
              <th>Service</th>
              <th class="ph-hide">Country</th>
              <th>Status</th>
              <th>Code</th>
              <th class="num ph-hide">Left</th>
              <th class="num ph-hide">Cost</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {activeNumbers.length === 0 ? (
              <tr>
                <td colSpan={8} class="muted">
                  No active numbers. Select a service and country above, then click Get number.
                </td>
              </tr>
            ) : (
              activeNumbers.map((n) => (
                <tr key={n.id} class={n.status === 'received' ? 'sel' : undefined}>
                  <td title={`ID: ${n.externalId}`}>
                    <span>{n.phone}</span> <CopyButton text={n.phone} />
                  </td>
                  <td>{n.serviceName}</td>
                  <td class="ph-hide">{n.countryName}</td>
                  <td class="status-cell">
                    <StatusBadge status={n.status} />
                  </td>
                  <td>
                    {n.code ? (
                      <>
                        <span class="otp">{n.code}</span> <CopyButton text={n.code} />
                      </>
                    ) : (
                      <span class="muted">—</span>
                    )}
                  </td>
                  <td class="num ph-hide">{fmtCountdown(n.expiresAt, now)}</td>
                  <td class="num ph-hide">{fmtMoney(n.price)}</td>
                  <td>
                    <span class="btns">
                      {n.provider === 'mock' ? (
                        <button type="button" onClick={() => act(n, 'simulate')} title="Deliver a simulated SMS immediately" disabled={!connected}>
                          ⏭ SMS
                        </button>
                      ) : null}
                      <button type="button" class="go" onClick={() => act(n, 'done')} title="Finish activation" disabled={!connected}>
                        Done
                      </button>
                      <button type="button" class="stop" onClick={() => act(n, 'cancel')} title="Cancel and refund if unused" disabled={!connected}>
                        Cancel
                      </button>
                    </span>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </Panel>

      <Panel
        title="Latest SMS"
        src="live incoming codes"
        right={
          <a
            class="btn"
            href="/inbox"
            onClick={(e) => {
              e.preventDefault();
              navigate('/inbox');
            }}
          >
            Open inbox
          </a>
        }
      >
        <table class="fixed">
          <colgroup>
            <col style="width:90px" />
            <col style="width:145px" />
            <col style="width:105px" />
            <col style="width:125px" />
            <col />
          </colgroup>
          <thead>
            <tr>
              <th>Time</th>
              <th>Phone</th>
              <th class="ph-hide">Service</th>
              <th>Code</th>
              <th>Message</th>
            </tr>
          </thead>
          <tbody>
            {latestMessages.length === 0 ? (
              <tr>
                <td colSpan={5} class="muted">
                  No SMS received yet.
                </td>
              </tr>
            ) : (
              latestMessages.map((m) => (
                <tr key={m.id} class={m.id === newestMsgId ? 'sel' : undefined}>
                  <td class="num">{fmtTime(m.receivedAt)}</td>
                  <td>{m.phone}</td>
                  <td class="ph-hide">{m.serviceName}</td>
                  <td>
                    {m.code ? (
                      <>
                        <span class="otp">{m.code}</span> <CopyButton text={m.code} />
                      </>
                    ) : (
                      <span class="muted">—</span>
                    )}
                  </td>
                  <td class="sms-text">{m.text}</td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </Panel>
    </>
  );
}
