# Style guide: classic admin panel

For Claude: build the user's app in this style. This file is complete, you do not need the original project. Copy the CSS in section 3 as it is, use the page skeleton in section 4, then follow the rules. When something is not covered, choose the plainer, denser, squarer option.

**The look in one sentence:** a dense, light-grey, monospace control panel, like a classic server admin page: square corners, thin grey borders, no shadows, real tables, and color only when it means something.

## 1. Hard rules

1. **Square corners everywhere.** `border-radius: 0`. The only round thing is the small "live" dot.
2. **No shadows**, no glass, no blur, no big gradients. The only gradient is the faint grey one on default buttons.
3. **One font: Iosevka** (monospace) for everything, headings and buttons too. Base size 13px, tables 12px.
4. **Borders make the structure**, not empty space: 1px grey lines around panels, table cells and cards.
5. **Color has a meaning:** green = good / up / running, red = bad / down / danger / real money, blue = links, selected, primary, amber = caution. Never use color as decoration.
6. **Light theme only**, dark blue top bar. Add a dark theme only if the user asks.
7. **Data first.** No hero sections, illustrations, marketing text, emoji or large empty areas. The first screen shows live data.
8. **Tables for lists**, not grids of cards. Cards are only for single key numbers, joined in one strip.
9. **Numbers** are right-aligned with `tabular-nums`, so they do not jump when they update.
10. **No UI library and no CSS framework** (no Tailwind, MUI, shadcn). One plain `style.css`.

## 2. Design values

| Use | Value |
|---|---|
| Page background / panel | `#f2f2f2` / `#fff` |
| Panel head, table head | `#e9e9e9` |
| Border: outer / inside tables | `#c8c8c8` / `#dcdcdc` |
| Text / muted text | `#222` / `#6b6b6b` |
| Top bar / its text / its lines | `#1f2d3d` / `#e8edf2` / `#33475c` |
| Line under the top bar | 3px `#3b6ea5` |
| Green / red / blue / amber | `#1a7f37` / `#c0392b` / `#1f5fa8` / `#9a6700` |
| Green tint / red tint / amber tint | `#dcf1e1` / `#f9e0de` / `#fdf3e1` |
| Even row / hovered row / selected row | `#fafafa` / `#eef4fb` / `#f4f8fc` |

| Text | Size |
|---|---|
| Page title `h1` | 18px bold |
| App name | 17px bold |
| Body, panel head, menu | 13px |
| Tables, buttons, inputs | 12px |
| Notes, badges, card labels (uppercase) | 11px |
| Key number in a card | 16-17px |

**Spacing:** 16px between panels, 16px 18px page padding, 5px 8px table cells, 6px 10px panel heads. Page width at most 1600px, centered.

## 3. CSS (copy as it is)

Font: `bun add @fontsource/iosevka` (or npm). Without a bundler, remove the two `@font-face` lines; the fallback fonts still fit.

```css
:root{--bg:#f2f2f2;--panel:#fff;--head:#e9e9e9;--line:#c8c8c8;--line2:#dcdcdc;--text:#222;--muted:#6b6b6b;--nav:#1f2d3d;--navtext:#e8edf2;--navline:#33475c;
--green:#1a7f37;--red:#c0392b;--blue:#1f5fa8;--yellow:#9a6700;--font:Iosevka,"Iosevka Term",ui-monospace,Menlo,Consolas,monospace}
@font-face{font-family:Iosevka;font-weight:400;font-display:swap;src:url(@fontsource/iosevka/files/iosevka-latin-400-normal.woff2) format("woff2")}
@font-face{font-family:Iosevka;font-weight:700;font-display:swap;src:url(@fontsource/iosevka/files/iosevka-latin-700-normal.woff2) format("woff2")}
*{box-sizing:border-box;border-radius:0!important;box-shadow:none!important}
html,body{margin:0;background:var(--bg);color:var(--text);font:13px/1.45 var(--font)}
html{overflow-y:scroll} /* the scrollbar is always there, so the page never moves sideways */
a{color:var(--blue);text-decoration:none}a:hover{text-decoration:underline}
main{padding:16px 18px;max-width:1600px;margin:0 auto}
footer{color:var(--muted);font-size:11px;text-align:center;padding:16px}
h1{font:bold 18px var(--font);margin:0 0 12px}

/* top bar */
.topbar{background:var(--nav);color:var(--navtext);display:flex;align-items:stretch;border-bottom:3px solid #3b6ea5;position:sticky;top:0;z-index:5}
.brand{font:bold 17px var(--font);padding:10px 18px;color:#fff;border-right:1px solid var(--navline);display:flex;align-items:center}
.brand span{color:#8fb8e8}
.nav{display:flex;flex-wrap:wrap}
.nav a{color:var(--navtext);padding:11px 14px;border-right:1px solid var(--navline);display:flex;align-items:center}
.nav a:hover{background:#2c3e52;text-decoration:none}
.nav a.active{background:var(--bg);color:var(--text);font-weight:bold}
.topright{margin-left:auto;display:flex;align-items:center;gap:12px;padding:0 14px;font-size:12px;white-space:nowrap}
.topright button{background:transparent;color:var(--navtext);border:1px solid #4a6079}.topright button:hover{background:#2c3e52}
.conn{min-width:15ch;text-align:center;font-size:11px;padding:2px 6px;border:1px solid #4a6079}.conn.ok{color:#9fe0b0}.conn.bad{color:#f3a59c}
.menubtn{display:none}

/* strip of key numbers: full width under the top bar (.topband), or inside a page (.cards) */
.cards{display:grid;grid-template-columns:repeat(auto-fit,minmax(120px,1fr));border:1px solid var(--line);background:var(--panel);margin-bottom:16px}
.card{padding:8px 12px;border-right:1px solid var(--line2);text-align:center}.card:last-child{border-right:none}
.card .k{color:var(--muted);font-size:11px;text-transform:uppercase;white-space:nowrap}
.card .v{font-size:17px;font-variant-numeric:tabular-nums;white-space:nowrap}
.card .sub{font-size:11px;color:var(--muted)}
.topband{background:var(--panel);border-bottom:1px solid var(--line)}.topband .cards{border:none;margin:0}

/* panel: grey head + white body */
.panel{background:var(--panel);border:1px solid var(--line);margin-bottom:16px;min-width:0}
.panel>.ph{background:var(--head);border-bottom:1px solid var(--line);padding:6px 10px;font-weight:bold;display:flex;justify-content:space-between;align-items:center;gap:8px}
.panel>.pb{overflow-x:auto}.panel>.pb.pad{padding:10px 12px}
.src{font-size:11px;color:var(--muted);font-weight:normal}

/* tables */
table{width:100%;font-size:12px;border-collapse:collapse;background:var(--panel);border:1px solid var(--line)}
th,td{padding:5px 8px;border:1px solid var(--line2);text-align:left;white-space:nowrap;vertical-align:top}
th{background:var(--head);color:#333}
tbody tr:nth-child(even) td{background:#fafafa}tbody tr:hover td{background:#eef4fb}tr.sel td{background:#f4f8fc}
td.num,th.num{text-align:right;font-variant-numeric:tabular-nums}td.c,th.c{text-align:center}
.list{height:max(300px,calc(100vh - 460px))}.list thead th{position:sticky;top:0;z-index:1} /* a list that can grow scrolls inside its panel and never pushes what is below */
table.fixed{table-layout:fixed}table.fixed td,table.fixed th{overflow:hidden;text-overflow:ellipsis}
.panel table{border:none}.panel table tr>*:first-child{border-left:none}.panel table tr>*:last-child{border-right:none}.panel table tr:last-child td{border-bottom:none}
td.cell-up{background:#dcf1e1!important;color:#1f7a3a;border-left:3px solid #8fd0a0!important;font-weight:bold;text-align:center}
td.cell-down{background:#f9e0de!important;color:#b0362c;border-left:3px solid #e6a29b!important;font-weight:bold;text-align:center}

/* meaning */
.pos{color:var(--green)}.neg{color:var(--red)}.muted{color:var(--muted)}
.badge{display:inline-block;padding:0 6px;font-size:11px;border:1px solid var(--line);background:#f6f6f6;text-transform:uppercase}
.badge.ok{color:#fff;background:var(--green);border-color:var(--green)}.badge.bad{color:#fff;background:var(--red);border-color:var(--red)}
.badge.info{color:var(--blue);border-color:var(--blue)}.badge.warn{color:var(--yellow);border-color:var(--yellow)}.badge.off{color:var(--muted)}
.livedot{display:inline-block;width:8px;height:8px;background:var(--red);border-radius:50%!important;animation:pulse 1.6s ease-in-out infinite}
@keyframes pulse{50%{opacity:.35}}

/* buttons */
button,.btn{font:12px var(--font);line-height:16px;padding:3px 10px;color:var(--text);background:linear-gradient(#fdfdfd,#e6e6e6);border:1px solid #a8a8a8;cursor:pointer;display:inline-block;vertical-align:middle}
button:hover,.btn:hover{background:#e0e0e0;text-decoration:none}button:disabled{opacity:.5;cursor:default}
button.primary,.btn.primary{background:var(--blue);color:#fff;border-color:#174a83}
button.go{background:var(--green);border-color:var(--green);color:#fff;font-weight:bold}
button.primary:hover,.btn.primary:hover,button.go:hover{filter:brightness(1.1)}
button.stop{background:#fff;border-color:var(--red);color:var(--red);font-weight:bold}button.stop:hover{background:var(--red);color:#fff}
button.caution{background:#fff;border-color:#b7791f;color:#8a5a12;font-weight:bold}button.caution:hover{background:#fdf3e1}
.btns{display:inline-flex;gap:6px;align-items:center;flex-wrap:wrap}
a:focus-visible,button:focus-visible,input:focus-visible,select:focus-visible,textarea:focus-visible{outline:2px solid #4a90d9;outline-offset:1px}

/* forms */
input,select,textarea,pre{font:12px var(--font);color:var(--text);background:#fff;border:1px solid #a8a8a8}
input,select{padding:4px 6px}textarea{width:100%;min-height:140px;padding:6px}
input:disabled,select:disabled,textarea:disabled{background:#e9e9e9;color:#555;border-color:#c4c4c4;cursor:not-allowed}
label{display:flex;flex-direction:column;gap:3px;color:#444;font-size:12px;font-weight:bold}label.inline{flex-direction:row;align-items:center;gap:6px}
pre{padding:8px;margin:0;overflow:auto;max-height:420px;background:#fbfbfb;border-color:var(--line)}
.log-warn{color:var(--yellow)}.log-error{color:var(--red)}.log-debug{color:var(--muted)}

/* tabs in a panel head (small) and as a row under it (large) */
.tabs a{display:inline-block;padding:2px 10px;border:1px solid var(--line);margin-left:-1px;font-weight:normal;background:#fff}
.tabs a.on{background:var(--blue);color:#fff;border-color:var(--blue)}
.stabs{display:flex;flex-wrap:wrap;background:#fafafa;border-bottom:1px solid var(--line)}
.stabs a{padding:9px 12px 7px;font-weight:bold;color:var(--muted);border-bottom:2px solid transparent;display:flex;gap:6px;align-items:center}
.stabs a:hover{color:var(--text);border-bottom-color:#c8d3df;text-decoration:none}
.stabs a.on{color:var(--blue);background:#fff;border-bottom-color:var(--blue)}
.stabs .cnt{font-size:11px;font-weight:normal;min-width:22px;padding:0 4px;text-align:center;background:#e6e9ed;color:#555}.stabs a.on .cnt{background:var(--blue);color:#fff}

/* layout */
.toolbar{display:flex;justify-content:space-between;align-items:center;gap:8px;margin-bottom:12px;flex-wrap:wrap;min-height:31px}.toolbar h1{margin:0}
.row{display:flex;gap:8px;align-items:center;flex-wrap:wrap}
.grid2{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:16px;align-items:start}
.side{display:flex;gap:14px;align-items:flex-start}.side>.body{flex:1;min-width:0}
.sidemenu{flex:0 0 210px;border:1px solid var(--line);background:#fff}
.sidemenu a{display:block;padding:8px 10px;border-bottom:1px solid #ececec;border-left:3px solid transparent;color:var(--text)}
.sidemenu a:hover{background:#f6f8fa;text-decoration:none}.sidemenu a.on{border-left-color:var(--blue);background:#eef3f9;color:var(--blue);font-weight:bold}

/* messages and loading */
.err{background:#fdecea;border:1px solid var(--red);color:#7a1d14;padding:8px 12px;margin-bottom:12px;white-space:pre-wrap}
.warnbox{background:#fff8e1;border:1px solid #d4a72c;padding:8px 12px;margin-bottom:12px}
.toast{position:fixed;right:16px;bottom:16px;z-index:20;max-width:420px}
.toast div{background:#fdecea;border:1px solid var(--red);color:#7a1d14;padding:8px 12px;margin-top:6px}
.toast div.ok{background:#eaf6ec;border-color:var(--green);color:#1a5c2b}
.spinner-wrap{position:fixed;inset:0;display:flex;align-items:center;justify-content:center;pointer-events:none;z-index:50}
.spinner-box{display:flex;align-items:center;gap:10px;padding:12px 18px;background:#fff;border:1px solid var(--line);color:var(--muted)}
.spinner{width:18px;height:18px;border:3px solid #d6dde6;border-top-color:var(--blue);animation:spin .8s linear infinite}
@keyframes spin{to{transform:rotate(360deg)}}
.loginwrap{max-width:360px;margin:9vh auto}.loginwrap input{width:100%;font-size:14px;padding:6px}.loginwrap button{width:100%;padding:6px;margin-top:12px}

/* tablet: the menu goes behind a button */
@media(max-width:1100px){.grid2{grid-template-columns:minmax(0,1fr)}}
@media(max-width:1000px){
.topbar{flex-wrap:wrap}.brand{border-right:none}
.menubtn{display:block;margin-left:auto;background:none!important;border:none;color:#fff;padding:0 16px;font-size:22px}
.nav,.topright{display:none;width:100%}
.topbar.open .nav{display:flex;flex-direction:column;border-top:1px solid var(--navline)}
.topbar.open .nav a{border-right:none;border-bottom:1px solid var(--navline);padding:13px 16px;font-size:15px}
.topbar.open .topright{display:flex;flex-wrap:wrap;margin:0;padding:12px 16px}
}
/* phone */
@media(max-width:760px){
html,body{font-size:14px}main{padding:10px 8px}h1{font-size:16px}
.cards{grid-template-columns:repeat(3,minmax(0,1fr))}.card{padding:8px 6px;border-bottom:1px solid var(--line2)}.card .v{font-size:14px;white-space:normal}.card .k{font-size:10px}
.panel>.ph{flex-wrap:wrap;padding:8px 10px}.toolbar{flex-direction:column;align-items:stretch}
.side{flex-direction:column}.sidemenu{flex:none;width:100%}
button,.btn{padding:8px 12px;font-size:13px}input,select,textarea{font-size:16px;padding:7px 8px} /* 16px stops iOS zooming in */
.ph-hide{display:none!important}
}
@media(prefers-reduced-motion:reduce){*{animation-duration:0s!important;transition:none!important}}
```

## 4. Page skeleton

Every page: top bar → optional strip of key numbers → `main` with panels → small footer.

```html
<div class="topbar">
  <div class="brand">My<span>App</span></div>
  <button class="menubtn" aria-label="Menu" onclick="this.parentNode.classList.toggle('open')">&#9776;</button>
  <nav class="nav"><a class="active" href="/">Dashboard</a><a href="/items">Items</a><a href="/reports">Reports</a><a href="/settings">Settings</a></nav>
  <div class="topright"><span class="conn ok">● server</span><button>Log out</button></div>
</div>
<div class="topband"><div class="cards">
  <div class="card"><div class="k">Running</div><div class="v">12 / 15</div></div>
  <div class="card"><div class="k">Today</div><div class="v pos">+$42.10</div><div class="sub">fees $1.20</div></div>
  <div class="card"><div class="k">Errors</div><div class="v neg">3</div></div>
  <div class="card"><div class="k">Updated</div><div class="v">14:02:31</div></div>
</div></div>
<main>
  <div class="toolbar">
    <h1>Dashboard</h1>
    <div class="row"><label class="inline">Type <select><option>All types</option></select></label><a class="btn" href="#">Export CSV</a></div>
  </div>
  <div class="grid2">
    <div class="panel">
      <div class="ph"><span>Items <span class="src">from the server</span></span>
        <span class="btns"><button class="go">▶ Start all</button><button class="stop">■ Stop all</button><button class="caution">↺ Reset</button><a class="btn primary" href="#">＋ New item</a></span></div>
      <div class="stabs"><a class="on" href="#">All <span class="cnt">15</span></a><a href="#">Active <span class="cnt">12</span></a></div>
      <div class="pb"><table>
        <thead><tr><th>Name</th><th>Status</th><th class="num">Count</th><th class="num">Result</th><th class="c">Trend</th></tr></thead>
        <tbody>
          <tr><td><a href="#">First item</a></td><td><span class="badge ok">running</span></td><td class="num">128</td><td class="num pos">+$12.40</td><td class="cell-up">▲ UP</td></tr>
          <tr><td><a href="#">Second item</a></td><td><span class="badge off">stopped</span></td><td class="num">64</td><td class="num neg">-$3.05</td><td class="cell-down">▼ DOWN</td></tr>
          <tr><td><a href="#">Third item</a></td><td><span class="badge bad">error</span></td><td class="num">0</td><td class="num">—</td><td class="c muted">—</td></tr>
        </tbody>
      </table></div>
    </div>
    <div class="panel">
      <div class="ph"><span>Results</span><span class="tabs"><a class="on" href="#">Day</a><a href="#">Week</a><a href="#">Month</a></span></div>
      <div class="pb pad"><p class="muted" style="margin:0">Nothing recorded yet.</p></div>
    </div>
  </div>
</main>
<footer>MyApp &middot; what it is, in a few words</footer>
```

## 5. How to use the parts

- **Panel:** the basic block. Title on the left, buttons or tabs on the right of its grey head. A table sits edge to edge (`.pb`), text and forms get padding (`.pb.pad`). Never put a panel in a panel.
- **Strip of cards:** 4 to 10 key numbers in one joined strip. Label on top, small and uppercase; number below; one optional small line under it.
- **Tables:** short column names, details in `title` tooltips. For tables that update live use `table.fixed` with a `<colgroup>`, so columns never move. Wide tables scroll sideways inside their panel.
- **Buttons:** `go` start, `stop` stop or delete, `caution` reset or anything risky, `primary` the one main action, plain for the rest. Labels are verbs with a small text symbol: ▶ ■ ↺ ⏭ ＋.
- **Dangerous actions** ask first, and say exactly what will happen and what is kept.
- **Badges** for state in one or two words. Never color alone: always with a word or a sign (▲ ▼ + −).
- **Settings page:** a table with Setting, Value, Default, Description. Every setting has a plain one-sentence description. On a phone each row becomes a stacked block.
- **Menus:** main pages in the top bar; sub-sections in a left side menu (`.side` + `.sidemenu`).
- **Login:** one narrow panel in the middle of the page (`.loginwrap`).
- **Icons:** few, simple 14px line SVGs with `stroke="currentColor"`, 2px lines. No icon library.

## 6. Numbers and text

- Missing value: `—`, never `0`, `null` or an empty cell. Money `$12.40`, `-$3.05`. Percent with a sign: `+3.2%`.
- Time `14:02:31` (24 h), date `12-23 14:02:31` in local time, length `3h 05m`, countdown `4:09`.
- Positive green, negative red, zero in normal text color.
- Private amounts can be hidden with an eye button (shown as `****`), remembered in `localStorage`.
- Plain, short English in sentence case: "No closed trades yet.", "Wrong password.". An error says what happened and what to do.

## 7. Charts

- Hand-made SVG or canvas on white, no chart library for simple lines. 2px lines, no filled areas, no smoothing.
- Grid `#ececec`, axis text 10px `#888`, dashed `#777` for limits, a dot with a white ring at the newest value, its label beside it.
- Series colors in this order: `#257de0` blue, `#f47230` orange, `#00b894` green.
- Mouse over: thin vertical line plus a small square white box with the values.
- In tables: a 40×14px line, green or red by its end value, with a dashed zero line.

## 8. Behavior

- Live data updates in place: no flashing, no animation.
- **No layout shift.** Nothing on the page may move unless the user moved it. This is a hard rule:
  - The page scrollbar is always visible (`html{overflow-y:scroll}`).
  - A list that can grow sits in a `.pb.list`: fixed height, scrolls inside its panel, sticky header.
  - Anything that loads later keeps its space from the start (`min-height` of the full content). Show the first page only when it is ready, not piece by piece.
  - Tables with live values use `table.fixed` and a `<colgroup>`. A value that is missing for a moment (`—`) must not change a column or row.
  - Status text that changes has a `min-width` for its longest text. Dropdowns that are filled later have a fixed width.
  - Toasts, spinners and error bars are `position:fixed` over the page. They never push content down.
  - Toolbars have the same height on every tab, also when a tab has no buttons.
- A spinner in the middle only for the first load or an action, and only after 200 ms. Background refreshes are silent.
- Results of actions: a toast at the bottom right, success 3 s, error 8 s.
- Always show if the data connection is alive (`● server` / `○ server down`). Never show old data as if it were live.
- Tabs and filters live in the URL, so back, reload and shared links work.
- A hidden browser tab stops its live connection and polling.
- Phone: menu behind the button, less important cards and columns hidden (`ph-hide`), large tables become simple rows with name, main number, status and buttons.

## 9. Technology (if the user has no other wish)

- **Bun + TypeScript (strict)**, **Preact + Vite** for the page, **Hono** for the server.
- The server gives JSON under `/api/*` and one Server-Sent Events stream (`/api/stream`) with the whole live state every 2 s. The browser draws everything.
- Small own router (History API) and a small observable store instead of a state library. Few dependencies.
- Settings are checked with **zod**; the text of `.describe()` becomes the help text on the settings page.
- Files: `web/src/main.tsx` (shell, menu, routes), `ui.tsx` (Panel, Card, Badge, formatting), `api.ts` (fetch, store, stream), `style.css`, `pages/*.tsx` one file a page. Server in `src/`.
- Secrets stay on the server in `.env`, never in the page. Login by an httpOnly cookie.

## 10. Check before you say it is done

- [ ] No round corners, no shadows, one font, no color without a meaning
- [ ] Numbers right-aligned, `—` for missing values, nothing jumps on update
- [ ] Layout shift is 0 on load, on refresh, when adding and deleting rows and when switching tabs (measure it with a `layout-shift` PerformanceObserver)
- [ ] Empty, loading, error and disconnected states all look intended
- [ ] Works at 1440px, 1000px and 390px wide, no sideways scrolling of the page itself
- [ ] Usable by keyboard, with a visible focus outline
- [ ] Looked at real screenshots of it, desktop and phone
