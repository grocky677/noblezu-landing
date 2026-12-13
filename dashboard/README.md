# Jet — Sales Dashboard Template

A complete sales CRM front end built with React and Vite. It has a coral theme in light and dark modes, an icon dock, a ⌘K command palette and fifteen pages, and it works on phones. Every number on the dashboard is computed from the same deals, leads and tasks, so the app behaves like a real CRM from the first run.

```bash
npm install
npm run dev      # http://localhost:5173
npm run build    # production files in ../dist/dashboard (served at /dashboard/)
npm run preview  # serve the production build
```

Requirements: Node 18+ and a current Chrome, Edge, Safari or Firefox.

---

## What's inside

### Dashboard
- **Command centre**
  - **Quarter target:** revenue won in the last 90 days, a target bar with a marker, deals closing in the next 30 days, the weighted forecast, win rate, reps online and a *New deal* button.
  - **Today:** a week strip with a dot for each day that has meetings or follow-ups, and that day's agenda. Tick off tasks or join meetings from there.
  - **Pipeline by stage:** hatched capsule columns you can switch between open, weighted and next 30 days.
  - **Hot leads:** a coral card splitting open leads into hot, warm and cold.
  - **Sales team:** each rep's quota attainment, who's online and who's on a call.
  - **Follow-ups:** a gauge for the week or month, plus deals won and deals in progress.
  - **Top deal:** the biggest weighted deal on a dark card, with stage tags, a checklist and ✓ *Mark as won*.
  - **Closing soon:** deal rows with the days left and win probability.
  - **Deal updates:** a live feed with filter chips, mute and copy-link.
- **Sales overview**
  - One filter row sets the period (3M, 6M or 12M) and the deal owner for everything below it.
  - KPI tiles with sparklines.
  - Charts: revenue vs target (line), sales funnel, deals won vs lost (columns), lead sources (donut), top performers against quota, sales activity (stacked columns), revenue by region, and NPS/CSAT.
  - Recent deals, tasks, and a CSV export.
- **Workspace:** messaging channels, quotes, meeting notes, clients by country, project deals, the meeting schedule, active projects, the quote pipeline and team activity.

### Pages
- **Pipeline:** a drag-and-drop kanban with six stages. Arrow buttons on each card also work by keyboard and touch.
- **Leads:** scoring and filters. A lead moves from New to Contacted to Qualified, and *Convert to deal* puts it in the pipeline.
- **Tasks:** calls, emails, meetings and to-dos, grouped into overdue, today, upcoming and done.
- **Clients:** a sortable client table.
- **Quotes:** draft, send and accept quotes.
- **Messages:** the client inbox. Each chat is tied to the contact's deal.
- **Calls:** a dialer, live calls, the call log and weekly minutes.
- **Meetings:** the schedule grid and agenda.
- **Projects** and **Notes**.
- **Files:** storage use, folders and uploads.
- **Recordings:** a call-recording player.
- **Saved** items.
- **Profile** and **Settings:** theme, notifications, pipeline stages, integrations and sessions.

### Everywhere
- Light and dark mode with an animated theme switch.
- Reduced-motion support.
- Keyboard shortcuts (press `?` to see them).
- An intro animation, page transitions, a hover spotlight on cards, and confetti when you win a deal.

---

## Customise it

| I want to… | Edit |
|---|---|
| Change the colours | `src/styles/theme.css` (see below) |
| Change the product name or currency | `src/config.js` |
| Add, remove, rename or reorder pages | `src/app/navigation.js` |
| Use my own data / connect an API | `src/app/crm.js`, `src/app/data.js`, `src/app/CrmApp.jsx` |
| Change the dashboard cards | `src/app/Board.jsx` + `src/styles/board.css` (command centre), `src/app/Overview.jsx` (charts), `src/app/Dashboard.jsx` (order) |
| Add an icon | `src/components/Icon.jsx` (24×24 line paths) |

### Colours
Every colour is a CSS variable in **`src/styles/theme.css`**. To rebrand, change the four brand values at the top:

```css
--brand: #f46b5e;        /* main colour: buttons, active states, first chart series */
--brand-light: #ff9c8c;  /* gradients, call-to-action fills */
--brand-soft: #fdd9d3;   /* tints and soft backgrounds (has its own dark-mode value) */
--brand-deep: #de5246;   /* hover, text on soft backgrounds */
```

The dock disc, banners, confetti, glows, progress bars and deal thumbnails all derive from these four values. Chart colours (`--c1`…`--c5` and `--o1`…`--o5`) are set separately for light and dark. They were checked for colour-blind readability, so re-check them if you change them.

### Name and currency
`src/config.js` holds the brand name (shown on the boot screen and in dialogs), the browser title, the currency (`code: 'EUR'`, `locale: 'de-DE'`, …) used for every amount, and the keys used to save preferences in the browser. The dashboard opens in dark mode unless `jet-theme` in localStorage is `light`.

### Pages
Each line in `src/app/navigation.js` is one page. It sets the `id` (also the URL, `#/id`), the label, the icon, `load` (the component) and `rail: false` if the page should stay out of the dock. Every page except the dashboard loads on demand, so adding pages doesn't slow down start-up.

### Data and backend
The demo data is generated on the fly from a fixed seed, so it's the same on every load, and all dates are relative to today:
- `src/app/crm.js` holds deals (24 months of them), leads and tasks, plus `computeMetrics()`, which produces every dashboard number and chart.
- `src/app/data.js` holds the team, clients, quotes, meetings, notes and projects.
- `src/app/CrmApp.jsx` keeps that data in React state and exposes it, along with actions such as `moveDeal`, `addDeal`, `advanceLead`, `addLead`, `toggleTask`, `addTask` and `addQuote`, through `useCrm()`.

To connect a real backend, replace the initial state in `CrmApp.jsx` with data from your API (for example a `useEffect` that fetches deals), and call your API inside the action functions. Pages and charts only read from `useCrm()`, so they don't need to change. A deal looks like this:

```js
{ id: 'D-3001', title: 'Annual licence', company: 'Helios', country: 'jp', owner: 'ava',
  source: 'referral', value: 24000, stage: 'proposal', reached: 2,
  created: -40, closed: null, expected: 12 }   // day offsets from today
```

---

## Project structure

```
src/
  config.js            brand name, currency, storage keys
  main.jsx, App.jsx    entry; theme, intro, toasts, app-level dialogs
  app/
    CrmApp.jsx         state, actions, routing, keyboard shortcuts
    navigation.js      the page list + on-demand page loading
    Shell.jsx          dock, top bar, ⌘K palette, boot intro
    Dashboard.jsx      dashboard layout
    Board.jsx          command centre (top of the dashboard)
    Overview.jsx       sales overview (KPIs and charts)
    Charts.jsx         line, column, bar, donut, funnel, sparkline and segmented-bar charts
    CrmPages.jsx       Pipeline, Leads, Tasks
    Pages.jsx          Clients, Quotes, Meetings, Projects, Notes
    pages/             Messages, Calls, Files, Recordings, Saved, Profile, Settings
    Modals.jsx         new deal / lead / task / quote / note / meeting forms
    crm.js, data.js    demo data and the maths behind every number
  components/          Icon, UI building blocks (popover, modal, segmented…)
  lib/                 formatting, motion helpers, dock magnification, effects
  styles/
    theme.css          ← every colour and motion token
    base.css           resets and shared building blocks
    app.css            app cards and pages
    frame.css          dock, top bar, palette, transitions, effects
    board.css          command centre
    crm.css            charts and CRM pages
    pages/*.css        one file per page in app/pages
```

## Performance
- **Small start-up bundle:** the dashboard ships in the main bundle (about 104 KB gzipped). Every other page is its own 2–9 KB file (gzipped), loaded on first visit and pre-fetched in the background shortly after start-up.
- **Cheap visuals:**
  - Cards are solid, with no backdrop blur.
  - Entrance animations only move and fade (no blur), and release their layers when they finish.
  - The hover spotlight reads no layout while the mouse moves.
  - Chart cards below the fold aren't drawn until you scroll near them.
- **Little re-rendering:** the dashboard maths is memoised, and the demo activity feed lives inside its own card, so it never re-renders the rest of the app.
- **Correct under zoom:** the app uses CSS `zoom: 0.8` on desktop, and the highlights that slide with the selection (the dock disc, tabs, segmented controls) calibrate for it, so they line up in every browser.
- **No runtime dependencies** besides React.
