import { useEffect, useState } from 'preact/hooks';
import { api, type AppState } from '../api';
import { Badge, fmtTime, Panel } from '../ui';

export function SettingsPage({ state, connected }: { state: AppState; connected: boolean }) {
  const [draft, setDraft] = useState<Record<string, string | number | boolean>>({ ...state.settings });
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    setDraft({ ...state.settings });
  }, [state.settings]);

  const setField = (key: string, value: string | number | boolean) => {
    setDraft((prev) => ({ ...prev, [key]: value }));
  };

  const save = async (e: Event) => {
    e.preventDefault();
    if (!connected || saving) return;
    setSaving(true);
    try {
      await api('/api/settings', { method: 'PUT', body: JSON.stringify(draft) }, 'Settings saved');
    } finally {
      setSaving(false);
    }
  };

  const restoreDefaults = () => {
    const defaults: Record<string, string | number | boolean> = {};
    for (const m of state.settingsMeta) defaults[m.key] = m.defaultValue;
    setDraft(defaults);
  };

  return (
    <>
      <div class="toolbar">
        <h1>Settings</h1>
        <div class="row">
          <button type="button" onClick={restoreDefaults}>↺ Load defaults</button>
          <button type="button" class="primary" disabled={!connected || saving} onClick={save}>
            Save settings
          </button>
        </div>
      </div>

      <form onSubmit={save}>
        <Panel title="Application settings" src="validated with zod">
          {state.provider.warning ? <div class="warnbox" style="margin:8px 10px">{state.provider.warning}</div> : null}
          <table class="settings-table">
            <thead>
              <tr>
                <th style="width:190px">Setting</th>
                <th style="width:200px">Value</th>
                <th style="width:110px">Default</th>
                <th>Description</th>
              </tr>
            </thead>
            <tbody>
              {state.settingsMeta.map((m) => (
                <tr key={m.key}>
                  <td><strong>{m.key}</strong></td>
                  <td>
                    {m.type === 'boolean' ? (
                      <label class="inline">
                        <input
                          type="checkbox"
                          checked={Boolean(draft[m.key])}
                          onChange={(e) => setField(m.key, (e.target as HTMLInputElement).checked)}
                        />
                        {draft[m.key] ? 'enabled' : 'disabled'}
                      </label>
                    ) : m.key === 'defaultCountry' ? (
                      <select
                        value={String(draft[m.key] ?? m.defaultValue)}
                        onChange={(e) => setField(m.key, (e.target as HTMLSelectElement).value)}
                      >
                        {state.countries.map((c) => (
                          <option key={c.code} value={c.code}>
                            {c.name} ({c.code})
                          </option>
                        ))}
                      </select>
                    ) : m.key === 'defaultService' ? (
                      <select
                        value={String(draft[m.key] ?? m.defaultValue)}
                        onChange={(e) => setField(m.key, (e.target as HTMLSelectElement).value)}
                      >
                        {state.services.map((s) => (
                          <option key={s.code} value={s.code}>
                            {s.name} ({s.code})
                          </option>
                        ))}
                      </select>
                    ) : m.type === 'number' ? (
                      <input
                        type="number"
                        min={m.min}
                        max={m.max}
                        value={String(draft[m.key] ?? m.defaultValue)}
                        onInput={(e) => setField(m.key, Number((e.target as HTMLInputElement).value))}
                      />
                    ) : (
                      <input
                        type="text"
                        value={String(draft[m.key] ?? m.defaultValue)}
                        onInput={(e) => setField(m.key, (e.target as HTMLInputElement).value)}
                      />
                    )}
                  </td>
                  <td class="muted">{String(m.defaultValue)}</td>
                  <td class="sms-text">{m.description}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </Panel>
      </form>

      <div class="grid2">
        <Panel title="SMS provider" src="configured in server .env">
          <table class="settings-table">
            <thead>
              <tr>
                <th>Key</th>
                <th>Status</th>
                <th>Notes</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td><strong>SMS_PROVIDER</strong></td>
                <td>
                  {state.provider.mode === 'mock' ? (
                    <Badge kind="warn">mock</Badge>
                  ) : (
                    <Badge kind="ok">sms-activate</Badge>
                  )}
                </td>
                <td class="sms-text">Set to <code>sms-activate</code> in <code>.env</code> to use real numbers.</td>
              </tr>
              <tr>
                <td><strong>SMS_API_URL</strong></td>
                <td class="sms-text">{state.provider.apiUrl}</td>
                <td class="sms-text">Compatible handler API endpoint URL.</td>
              </tr>
              <tr>
                <td><strong>SMS_API_KEY</strong></td>
                <td>
                  {state.provider.apiKeySet ? (
                    <Badge kind="ok">configured</Badge>
                  ) : (
                    <Badge kind="off">not set</Badge>
                  )}
                </td>
                <td class="sms-text">Kept on the server only; never sent to the browser.</td>
              </tr>
            </tbody>
          </table>
        </Panel>

        <Panel title="Event log" src={`last ${state.logs.length}`}>
          <pre>
            {state.logs.length === 0
              ? 'No events recorded yet.'
              : state.logs.map((l) => (
                  <div
                    key={l.id}
                    class={
                      l.level === 'error'
                        ? 'log-error'
                        : l.level === 'warn'
                          ? 'log-warn'
                          : l.level === 'debug'
                            ? 'log-debug'
                            : undefined
                    }
                  >
                    {fmtTime(l.ts)} [{l.level.toUpperCase()}] {l.message}
                  </div>
                ))}
          </pre>
        </Panel>
      </div>
    </>
  );
}
