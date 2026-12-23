import { setQueryParams, type AppState } from '../api';
import { CopyButton, fmtDateTime, Panel } from '../ui';

export function InboxPage({ state, search }: { state: AppState; search: string }) {
  const params = new URLSearchParams(search);
  const q = params.get('q') ?? '';
  const serviceFilter = params.get('service') ?? '';

  const needle = q.trim().toLowerCase();
  const filtered = state.messages.filter((m) => {
    if (serviceFilter && m.service !== serviceFilter) return false;
    if (!needle) return true;
    return (
      m.phone.toLowerCase().includes(needle) ||
      m.serviceName.toLowerCase().includes(needle) ||
      m.text.toLowerCase().includes(needle) ||
      (m.code ?? '').includes(needle)
    );
  });

  return (
    <>
      <div class="toolbar">
        <h1>SMS inbox</h1>
        <div class="row">
          <label class="inline">
            Service
            <select
              class="sel-w"
              value={serviceFilter}
              onChange={(e) => setQueryParams({ service: (e.target as HTMLSelectElement).value })}
              aria-label="Filter by service"
            >
              <option value="">All services</option>
              {state.services.map((s) => (
                <option key={s.code} value={s.code}>
                  {s.name}
                </option>
              ))}
            </select>
          </label>
          <label class="inline">
            Search
            <input
              type="text"
              value={q}
              placeholder="phone, code, text"
              onInput={(e) => setQueryParams({ q: (e.target as HTMLInputElement).value })}
              aria-label="Search SMS messages"
            />
          </label>
          <a class="btn" href="/api/export">Export CSV</a>
        </div>
      </div>

      <Panel
        title="Received messages"
        src={`${filtered.length} of ${state.messages.length}`}
        listTall
      >
        <table class="fixed">
          <colgroup>
            <col style="width:130px" />
            <col style="width:150px" />
            <col style="width:105px" />
            <col style="width:100px" />
            <col style="width:125px" />
            <col />
          </colgroup>
          <thead>
            <tr>
              <th>Received</th>
              <th>Phone</th>
              <th class="ph-hide">Service</th>
              <th class="ph-hide">Sender</th>
              <th>Code</th>
              <th>Message</th>
            </tr>
          </thead>
          <tbody>
            {filtered.length === 0 ? (
              <tr>
                <td colSpan={6} class="muted">
                  {state.messages.length === 0
                    ? 'No SMS messages recorded yet.'
                    : 'No messages match the current filter.'}
                </td>
              </tr>
            ) : (
              filtered.map((m) => (
                <tr key={m.id}>
                  <td class="num">{fmtDateTime(m.receivedAt)}</td>
                  <td>
                    {m.phone} <CopyButton text={m.phone} />
                  </td>
                  <td class="ph-hide">{m.serviceName}</td>
                  <td class="ph-hide">{m.sender}</td>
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
