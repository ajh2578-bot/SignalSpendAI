# Architecture

## Overview

SignalSpend is an Expo app using file-based routing (Expo Router) with a local-first data model. Data is stored locally via AsyncStorage JSON. An optional Node server provides authentication, Plaid token exchange, and Postgres-backed storage for server-side sync.

## Data flow

- UI screens read and write through `lib/db`.
- Auth tokens are stored in AsyncStorage (`lib/utils/user`).
- Sync pulls stored transactions from the server (`lib/sync`) and writes them into local storage.
- Analytics and forecasts are computed from local data (`lib/analytics`).

## Folder layout

- `app/` - routes, layouts, and screens
- `components/` - shared UI components
- `lib/` - data access, sync, analytics, config
- `server/` - optional API for Plaid and auth
- `docs/` - release, privacy, and development docs

## Planned improvements

- Migrate local storage to SQLite (migration stub exists in `lib/db/migrations`).
- Add category joins for richer insights.
- Expand budget management and recurring transaction rules.
