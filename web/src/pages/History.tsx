import { api, setQueryParams, type AppState } from '../api';
import { fmtDateTime, fmtDuration, fmtMoney, Panel, StatusBadge } from '../ui';

const TABS = [
  { key: 'all', label: 'All' },
  { key: 'completed', label: 'Done' },
  { key: 'cancelled', label: 'Cancelled' },
  { key: 'expired', label: 'Expired' },
] as const;

export function HistoryPage({ state, search, connected }: { state: AppState; search: string; connected: boolean }) {
  const params = new URLSearchParams(search);
  const tab = params.get('status') ?? 'all';

  const closed = state.numbers.filter((n) => n.status === 'completed' || n.status === 'cancelled' || n.status === 'expired');
  const filtered = tab === 'all' ? closed : closed.filter((n) => n.status === tab);

  const counts = {
    all: closed.length,
    completed: closed.filter((n) => n.status === 'completed').length,
    cancelled: closed.filter((n) => n.status === 'cancelled').length,
    expired: closed.filter((n) => n.status === 'expired').length,
  };

  const remove = async (id: string, phone: string) => {
    if (!window.confirm(`Delete history record for ${phone}? Its SMS messages will also be removed.`)) return;
    await api(`/api/numbers/${id}`, { method: 'DELETE' }, `Removed ${phone}`);
  };

  const resetHistory = async () => {
    const extra = state.provider.mode === 'mock' ? ' Mock balance will be reset to $25.00.' : '';
    if (!window.confirm(`Clear all closed history records and their messages? Active numbers are kept.${extra}`)) return;
    await api('/api/reset', { method: 'POST' }, 'Closed history cleared');
  };

  return (
    <>
      <div class="toolbar">
        <h1>History</h1>
        <div class="row">
          <a class="btn" href="/api/export">Export CSV</a>
          <button type="button" class="caution" disabled={!connected} onClick={resetHistory}>
            ↺ Reset history
          </button>
        </div>
      </div>

      <Panel
        title="Closed activations"
        src="completed, cancelled, expired"
        tabs={
          <div class="stabs">
            {TABS.map((t) => (
              <a
                key={t.key}
                href={`/history${t.key === 'all' ? '' : `?status=${t.key}`}`}
                class={tab === t.key ? 'on' : undefined}
                onClick={(e) => {
                  e.preventDefault();
                  setQueryParams({ status: t.key === 'all' ? null : t.key });
                }}
              >
                {t.label} <span class="cnt">{counts[t.key]}</span>
              </a>
            ))}
          </div>
        }
        listTall
      >
        <table class="fixed">
          <colgroup>
            <col style="width:130px" />
            <col style="width:150px" />
            <col style="width:105px" />
            <col style="width:110px" />
            <col style="width:95px" />
            <col style="width:90px" />
            <col style="width:72px" />
            <col style="width:78px" />
            <col style="width:78px" />
          </colgroup>
          <thead>
            <tr>
              <th>Created</th>
              <th>Phone</th>
              <th>Service</th>
              <th class="ph-hide">Country</th>
              <th>Status</th>
              <th>Code</th>
              <th class="num ph-hide">Cost</th>
              <th class="num ph-hide">Length</th>
              <th>Action</th>
            </tr>
          </thead>
          <tbody>
            {filtered.length === 0 ? (
              <tr>
                <td colSpan={9} class="muted">
                  No closed activations yet.
                </td>
              </tr>
            ) : (
              filtered.map((n) => (
                <tr key={n.id}>
                  <td class="num">{fmtDateTime(n.createdAt)}</td>
                  <td>{n.phone}</td>
                  <td>{n.serviceName}</td>
                  <td class="ph-hide">{n.countryName}</td>
                  <td class="status-cell">
                    <StatusBadge status={n.status} />
                  </td>
                  <td>{n.code ? <span class="otp">{n.code}</span> : <span class="muted">—</span>}</td>
                  <td class="num ph-hide">{n.status === 'cancelled' || n.status === 'expired' ? '—' : fmtMoney(n.price)}</td>
                  <td class="num ph-hide">{fmtDuration(n.createdAt, n.closedAt)}</td>
                  <td>
                    <button type="button" class="stop" disabled={!connected} onClick={() => remove(n.id, n.phone)}>
                      Delete
                    </button>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </Panel>
    </>
  );
}
