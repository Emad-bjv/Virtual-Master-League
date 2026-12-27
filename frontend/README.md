# Virtual Master League web client

React and Vite power the league dashboard, live matches and club management. Capacitor packages the web build for Android.

## Run locally

Use Node.js 22 and run these commands from this directory.

```sh
npm ci
npm run dev
```

Open http://localhost:3000 with the Django ASGI server running on 127.0.0.1:8000. Vite proxies `/api`, `/media` and WebSocket traffic under `/ws`. To use another backend, set `VML_DEV_ORIGIN` to its HTTP origin in the shell before starting Vite. Never put credentials in client variables.

## Check and package

| Command | Purpose |
| --- | --- |
| `npm run lint` | Check client code with Oxlint |
| `npm run build` | Create the production site in `dist/` |
| `npm run check:players` | Verify player photo aliases after building |
| `npm run preview` | Inspect the compiled site locally |
| `npm run cap:sync` | Build and copy web assets into Android |
| `npm run cap:open` | Open Android Studio |

For Android, set `VITE_API_BASE_URL` and `VITE_WS_BASE_URL` to reachable endpoints ending in `/api` and `/ws` before building. Use HTTPS and WSS for deployed services.

## Code map

- [API client](src/services/api.js) handles requests and token refresh.
- [Authentication context](src/context/AuthContext.jsx) manages the signed-in user.
- [Standings](src/components/team/LeagueStandingsTable.jsx) renders the league table.
- [Player photos](src/utils/playerPhotos.js) resolves player names and media URLs.

See the [project guide](../README.md) for account setup and backend checks.
