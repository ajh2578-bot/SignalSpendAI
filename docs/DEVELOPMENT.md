# Development guide

## Requirements

- Node.js 18+ and npm
- Expo CLI via `npx expo`

## Client setup

1. Copy `.env.example` to `.env` and update `EXPO_PUBLIC_API_URL` if needed.
2. Install dependencies:

```bash
npm install
```

3. Start the app:

```bash
npx expo start
```

### Running on device

If you run on a physical device, replace `localhost` with your machine IP in `EXPO_PUBLIC_API_URL`.

## Server setup (optional)

```bash
cd server
npm install
cp .env.example .env
# set PLAID_CLIENT_ID, PLAID_SECRET, JWT_SECRET, MASTER_KEY, DATABASE_URL
npm start
```

## Useful scripts

- `npm run lint` - ESLint
- `npm run typecheck` - TypeScript (no emit)

## Local data

Local storage uses AsyncStorage JSON. In dev builds, Settings > Developer Tools provides:

- Seed Demo Data
- Clear Local Data

## Monitoring

Sentry is wired for crash reporting. Set `EXPO_PUBLIC_SENTRY_DSN` in `.env` to enable it.
