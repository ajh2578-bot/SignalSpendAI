# SignalSpend - Financial goals tracker with personalized insights (Expo)

Local-first finance companion built with Expo. It helps you reach financial goals through awareness and personalized recommendations based on spending history and income. Data is stored locally via AsyncStorage JSON, with an optional Node server for Plaid linking and auth.

## Quick start

1. Copy `.env.example` to `.env` and adjust `EXPO_PUBLIC_API_URL` if needed.
2. Install dependencies:

```bash
npm install
```

3. Start the app:

```bash
npx expo start
```

## Server (optional)

The server provides auth, Plaid token exchange, and Postgres-backed storage. From a second terminal:

```bash
cd server
npm install
cp .env.example .env
# set PLAID_CLIENT_ID, PLAID_SECRET, JWT_SECRET, MASTER_KEY
npm start
```

In the app, login and then use Settings > Connect Bank.

## Environment variables

- `EXPO_PUBLIC_API_URL` - Base URL for the server (default: `http://localhost:8000`).
- `EXPO_PUBLIC_APP_ENV` - Optional environment label (`development`, `staging`, `production`).

## Developer tools

In dev builds, open Settings > Developer Tools to seed demo data or clear local storage.

## Project structure

- `app/` - Screens and routing (Expo Router).
- `components/` - Shared UI primitives.
- `lib/` - Data access, sync, analytics, config helpers.
- `server/` - Optional API for Plaid and auth.

## Docs

- `docs/DEVELOPMENT.md`
- `docs/ARCHITECTURE.md`
- `docs/PLAY_STORE.md`
- `docs/PRIVACY.md`
- `docs/RENDER_DEPLOY.md`
