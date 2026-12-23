import { api, navigate, setQueryParams, type AppState } from '../api';
import { fmtMoney, Panel } from '../ui';

export function ServicesPage({ state, search, connected }: { state: AppState; search: string; connected: boolean }) {
  const params = new URLSearchParams(search);
  const countryCode = params.get('country') ?? String(state.settings.defaultCountry ?? 'us');
  const country = state.countries.find((c) => c.code === countryCode) ?? state.countries[0]!;

  const quickGet = async (serviceCode: string, serviceName: string) => {
    await api(
      '/api/numbers',
      { method: 'POST', body: JSON.stringify({ service: serviceCode, country: country.code }) },
      `Assigned ${serviceName} (${country.name}) number`
    );
    navigate('/');
  };

  return (
    <>
      <div class="toolbar">
        <h1>Services</h1>
        <div class="row">
          <label class="inline">
            Country
            <select
              class="sel-w"
              value={country.code}
              onChange={(e) => setQueryParams({ country: (e.target as HTMLSelectElement).value })}
              aria-label="Pricing country"
            >
              {state.countries.map((c) => (
                <option key={c.code} value={c.code}>
                  {c.name} ({c.dial})
                </option>
              ))}
            </select>
          </label>
        </div>
      </div>

      <Panel
        title="Supported social platforms"
        src={`${country.name} (${country.dial}) pricing & ${state.provider.mode === 'mock' ? 'estimated sandbox stock' : 'catalog rates'}`}
      >
        <table class="fixed">
          <colgroup>
            <col style="width:160px" />
            <col style="width:75px" />
            <col style="width:95px" />
            <col style="width:95px" />
            <col style="width:95px" />
            <col style="width:110px" />
          </colgroup>
          <thead>
            <tr>
              <th>Service</th>
              <th class="ph-hide">Code</th>
              <th class="num">Price</th>
              <th class="num ph-hide">Stock</th>
              <th class="num ph-hide">Success</th>
              <th>Action</th>
            </tr>
          </thead>
          <tbody>
            {state.services.map((s) => {
              const price = s.prices[country.code] ?? s.basePrice;
              const stock = s.stocks[country.code] ?? 0;
              return (
                <tr key={s.code}>
                  <td>{s.name}</td>
                  <td class="ph-hide muted">{s.code}</td>
                  <td class="num">{fmtMoney(price)}</td>
                  <td class="num ph-hide">{stock}</td>
                  <td class={`num ph-hide${s.successRate >= 95 ? ' pos' : ''}`}>{s.successRate.toFixed(1)}%</td>
                  <td>
                    <button
                      type="button"
                      class="primary"
                      disabled={!connected || stock <= 0}
                      onClick={() => quickGet(s.code, s.name)}
                    >
                      ＋ Get
                    </button>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </Panel>
    </>
  );
}
