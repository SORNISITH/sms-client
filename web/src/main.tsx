import { render } from 'preact';
import { useEffect, useState } from 'preact/hooks';
import './style.css';
import { navigate, startStore, useStore } from './api';
import { Card, fmtMoney, fmtTime } from './ui';
import { NumbersPage } from './pages/Numbers';
import { InboxPage } from './pages/Inbox';
import { ServicesPage } from './pages/Services';
import { HistoryPage } from './pages/History';
import { SettingsPage } from './pages/Settings';

const NAV = [
  { href: '/', label: 'Numbers' },
  { href: '/inbox', label: 'Inbox' },
  { href: '/services', label: 'Services' },
  { href: '/history', label: 'History' },
  { href: '/settings', label: 'Settings' },
];

const HIDE_BAL_KEY = 'creater_hide_balance';

function App() {
  const { state, connected, error, toasts, busy, route, search } = useStore();
  const [menuOpen, setMenuOpen] = useState(false);
  const [hideBalance, setHideBalance] = useState(() => {
    try {
      return localStorage.getItem(HIDE_BAL_KEY) === '1';
    } catch {
      return false;
    }
  });

  useEffect(() => {
    startStore();
  }, []);

  const toggleBalance = () => {
    const next = !hideBalance;
    setHideBalance(next);
    try {
      localStorage.setItem(HIDE_BAL_KEY, next ? '1' : '0');
    } catch {
      // Ignore storage failures in private browsing.
    }
  };

  const onNav = (e: Event, href: string) => {
    e.preventDefault();
    setMenuOpen(false);
    navigate(href);
  };

  const renderPage = () => {
    if (!state) {
      return (
        <div class="panel" style="min-height:360px">
          <div class="ph"><span>Loading</span></div>
          <div class="pb pad">
            <p class="muted" style="margin:0">
              {error ? `Unable to load server state: ${error}` : 'Connecting to creater server...'}
            </p>
          </div>
        </div>
      );
    }

    switch (route) {
      case '/inbox':
        return <InboxPage state={state} search={search} />;
      case '/services':
        return <ServicesPage state={state} search={search} connected={connected} />;
      case '/history':
        return <HistoryPage state={state} search={search} connected={connected} />;
      case '/settings':
        return <SettingsPage state={state} connected={connected} />;
      default:
        return <NumbersPage state={state} connected={connected} />;
    }
  };

  return (
    <>
      <div class={`topbar${menuOpen ? ' open' : ''}`}>
        <div class="brand">
          crea<span>ter</span>
        </div>
        <button
          type="button"
          class="menubtn"
          aria-label="Menu"
          aria-expanded={menuOpen}
          onClick={() => setMenuOpen((o) => !o)}
        >
          &#9776;
        </button>
        <nav class="nav" aria-label="Main">
          {NAV.map((item) => (
            <a
              key={item.href}
              href={item.href}
              class={route === item.href ? 'active' : undefined}
              onClick={(e) => onNav(e, item.href)}
            >
              {item.label}
            </a>
          ))}
        </nav>
        <div class="topright">
          <span class={`conn ${connected ? 'ok' : 'bad'}`}>
            {connected ? '● server' : '○ server down'}
          </span>
        </div>
      </div>

      <div class="topband">
        <div class="cards">
          <Card
            label="Active"
            value={state ? `${state.summary.active} / ${String(state.settings.maxActiveNumbers)}` : '—'}
          />
          <Card
            label="Waiting"
            value={state ? String(state.summary.waiting) : '—'}
          />
          <Card
            label="SMS today"
            value={state ? String(state.summary.smsToday) : '—'}
            tone={state && state.summary.smsToday > 0 ? 'pos' : undefined}
            className="ph-hide"
          />
          <Card
            label="Done"
            value={state ? String(state.summary.completed) : '—'}
            className="ph-hide"
          />
          <Card
            label="Balance"
            value={hideBalance ? '****' : fmtMoney(state?.balance)}
            sub={state ? (state.provider.mode === 'mock' ? 'mock credit' : 'live') : '—'}
            action={
              <button
                type="button"
                class="eyebtn"
                onClick={toggleBalance}
                title={hideBalance ? 'Show balance' : 'Hide balance'}
                aria-label={hideBalance ? 'Show balance' : 'Hide balance'}
              >
                {hideBalance ? 'show' : 'hide'}
              </button>
            }
          />
          <Card
            label="Provider"
            value={state ? (state.provider.mode === 'mock' ? 'MOCK' : 'LIVE') : '—'}
            tone={state ? (state.provider.mode === 'mock' ? 'muted' : 'pos') : undefined}
            className="ph-hide"
          />
          <Card
            label="Updated"
            value={state ? fmtTime(state.updatedAt) : '—'}
            className="ph-hide"
          />
        </div>
      </div>

      <main>
        {renderPage()}
      </main>

      <footer>creater &middot; temporary phone numbers and SMS inbox</footer>

      {!connected && state ? (
        <div class="err" style="position:fixed;left:16px;bottom:16px;z-index:20;margin:0;max-width:420px">
          Server connection lost. Showing last snapshot from {fmtTime(state.updatedAt)}.
        </div>
      ) : null}

      {busy ? (
        <div class="spinner-wrap" aria-live="polite">
          <div class="spinner-box">
            <div class="spinner" />
            <span>Working...</span>
          </div>
        </div>
      ) : null}

      <div class="toast" aria-live="polite">
        {toasts.map((t) => (
          <div key={t.id} class={t.kind === 'ok' ? 'ok' : undefined}>
            {t.text}
          </div>
        ))}
      </div>
    </>
  );
}

render(<App />, document.getElementById('app')!);
