# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Commands

```bash
npm install          # install dependencies
npm run dev          # dev server with hot reload (also: npm run serve)
npm run build        # production build → dist/
npm run lint         # ESLint
```

There are no tests. The GitHub Action (`.github/workflows/build-release.yml`) builds and publishes a release on any tag push.

## Architecture

Single-page Vue 3 app (Vite, Vue Router 4 hash history, no CSS framework: styles are in `src/assets/main.css`). The built `dist/` is served as static files by the `departure-web` FastAPI server; all API calls are same-origin relative paths (e.g. `/tfl-tube/lines`, `/ns/start-client`).

### Shell and routing

`App.vue` is the layout shell: operator sidebar, top bar (board status, *Tweaks* panel), toasts, and `<router-view>`. `components/CommandPalette.vue` (Ctrl+K) switches operators, and `components/TweaksPanel.vue` edits display settings, which are kept in `localStorage`. Operators disabled server-side (`GET /providers`) are hidden.

`src/router/index.js` maps paths to view components. Hash history means the built files work when served from any sub-path.

### Operator views

Each operator has one view in `src/views/` with two panels:

- **Search panel** — debounced live search calling a backend `/search/` endpoint, results rendered as a clickable list that populates the form fields. Flights has a Search button instead of live search, which Nominatim's usage policy forbids.
- **Departures panel** — form fields pre-populated by the search, plus a "Start the board" button that POSTs to `/start-client`.

### Global services

`App.vue` provides `pushToast(message, kind)`, `setRunning(config)` and `running`, which views consume with `inject`. `axios` is imported directly in each component that needs it — there is no axios plugin.

### Adding a new operator

1. Create `src/views/MyOperator.vue` following the two-panel pattern.
2. Add a route in `src/router/index.js`.
3. Add an entry to `allOperators` in `App.vue`'s `data()`.
