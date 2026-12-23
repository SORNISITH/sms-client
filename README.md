# creater

Temporary phone numbers and an SMS inbox for creating social accounts that require phone verification. Dense, monospace admin panel built with Bun, Hono, Preact and Vite.

Ships with a **mock sandbox** (simulated numbers and SMS, no provider needed) and a **live mode** that speaks the `sms-activate`-compatible handler API.

![Numbers dashboard](docs/shot-numbers.png)

## Features

- **Get a number** for 10 social platforms (Telegram, WhatsApp, Discord, Instagram, Google, X, TikTok, Facebook, Signal, Snapchat) across 10 countries, with per-country pricing and stock.
- **Live SMS inbox** with OTP extraction and one-click copy of numbers and codes.
- **Active numbers** with countdown, cost, and actions: deliver test SMS (sandbox), mark done, cancel (refund when unused and no SMS arrived).
- **History** of completed, cancelled, and expired activations with CSV export and a reset.
- **Settings** validated with zod on the server; help text comes from each field's `.describe()`.
- **Live updates** over Server-Sent Events (every 2 s), connection indicator, pause when the tab is hidden.
- Balance can be hidden (`****`) and is remembered in `localStorage`.
- Responsive: usable at 1440px, 1000px, and 390px wide.

## Screenshots

| Page | View |
| --- | --- |
| Numbers | ![Numbers](docs/shot-numbers.png) |
| SMS inbox | ![Inbox](docs/shot-inbox.png) |
| Services | ![Services](docs/shot-services.png) |
| History | ![History](docs/shot-history.png) |
| Settings | ![Settings](docs/shot-settings.png) |
| Phone (390px) | ![Mobile](docs/shot-numbers-mobile.png) |

## Requirements

- [Bun](https://bun.sh) 1.2+ (server runtime, bundler, tests)
- Node 20+ only if you want to run Vite outside Bun

## Quick start

```bash
bun install
bun run build      # builds the UI into dist/
bun run start      # serves UI + API on http://localhost:3000
```

Development with hot reload:

```bash
bun run dev        # API on :3000
bun run dev:web    # Vite UI on :5173, proxies /api to :3000
```

The first start seeds a sandbox with sample activations and a **$25 mock balance** in `data/state.json`.

## Configuration

Copy `.env.example` to `.env` and edit it. `.env` is git-ignored.

| Variable | Default | Description |
| --- | --- | --- |
| `PORT` | `3000` | HTTP port for the server. |
| `SMS_PROVIDER` | `mock` | `mock` for the built-in sandbox, `sms-activate` for real numbers. |
| `SMS_API_URL` | `https://api.sms-activate.ae/stubs/handler_api.php` | Provider handler API endpoint (live mode only). |
| `SMS_API_KEY` | empty | Your provider API key (live mode only). Never sent to the browser. |

If `SMS_PROVIDER=sms-activate` but the key or URL is missing, the app logs a warning and falls back to the sandbox instead of crashing.

### Connecting a real SMS provider

1. Sign up with a provider that implements the SMS-Activate handler API (`getBalance`, `getNumber`, `getStatus`, `setStatus`) and add a small test balance.
2. Copy the API key and handler API URL from the provider's dashboard into `.env`.
3. Restart the server. The top strip should show **LIVE** and your provider balance.

Service codes and country IDs live in `src/catalog.ts` (`SERVICES`, `COUNTRIES[].apiCode`); adjust them if your provider uses different identifiers. Keep in mind social platforms often reject VoIP or recycled numbers, so prefer real-SIM stock, and use numbers only within each platform's terms of service and local laws.

## How it works

```
web/src/main.tsx ── pages/*.tsx ── ui.tsx
        │
      api.ts (store, router, SSE client)
        │  fetch /api/*  +  EventSource /api/stream
        ▼
src/index.ts (Hono routes) ── src/store.ts ── src/catalog.ts / src/settings.ts
                                  │
                            data/state.json (+ provider API)
```

- Every 2 s the server ticks: expires numbers past their TTL (refunding unused sandbox numbers), delivers scheduled mock SMS, and polls real provider activations.
- The whole app state is pushed over one SSE stream; the browser re-renders in place with no layout shift.
- State persists to `data/state.json`, so active numbers survive a restart.

## API

| Method | Path | Purpose |
| --- | --- | --- |
| `GET` | `/api/state` | Full application state. |
| `GET` | `/api/stream` | SSE stream (`state` event every 2 s or on change). |
| `POST` | `/api/numbers` | Request a number: `{ "service": "tg", "country": "us" }`. |
| `POST` | `/api/numbers/:id/simulate` | Deliver a test SMS (sandbox only). |
| `POST` | `/api/numbers/:id/done` | Mark activation complete. |
| `POST` | `/api/numbers/:id/cancel` | Cancel (refund when unused). |
| `DELETE` | `/api/numbers/:id` | Delete a closed record and its messages. |
| `GET`/`PUT` | `/api/settings` | Read or update validated settings. |
| `POST` | `/api/reset` | Clear closed history (resets mock balance). |
| `GET` | `/api/export` | Download activation history as CSV. |

Errors return `{ "error": "plain English message" }` with a 4xx status.

## Project structure

```
src/                 server
  index.ts           Hono app, routes, SSE, static hosting
  store.ts           state, persistence, provider adapter, OTP parsing
  catalog.ts         services and countries
  settings.ts        zod schema + settings metadata
  store.test.ts      unit tests
web/
  index.html
  src/
    main.tsx         shell, top bar, routes
    api.ts           fetch helpers, observable store, SSE client
    ui.tsx           Panel, Card, Badge, formatters
    style.css        the whole design system
    pages/           Numbers, Inbox, Services, History, Settings
docs/                screenshots
data/                runtime state (git-ignored)
```

## Scripts

```bash
bun run dev        # start the API
bun run dev:web    # start the Vite UI
bun run build      # build the UI to dist/
bun run start      # production server (serves dist/)
bun test           # unit tests
bun run typecheck  # tsc --noEmit
```

## Notes and limits

- No authentication: intended for local or trusted-network use. Do not expose it to the internet as-is.
- `data/state.json` is plain JSON on disk; it holds no provider secrets (those stay in `.env`).
- Pricing, stock, and success rates are catalog estimates; real stock and price come from your provider in live mode.
- Sandbox numbers and SMS are clearly fake (`MOCK` badge) and never leave your machine.
