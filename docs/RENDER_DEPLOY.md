# Render deployment (API + Postgres)

## Create services

1. Create a new Postgres database in Render.
2. Create a new Web Service for the `server/` folder.

## Environment variables (Web Service)

- `PLAID_CLIENT_ID`
- `PLAID_SECRET`
- `PLAID_ENV` (sandbox | development | production)
- `JWT_SECRET`
- `MASTER_KEY`
- `DATABASE_URL` (from Render Postgres)
- `DATABASE_SSL=true`
- `PORT=8000` (Render sets `PORT` automatically, but this keeps local parity)

## Build & start commands

- Build: `npm install`
- Start: `npm start`

## Notes

- Ensure `DATABASE_URL` includes the full connection string provided by Render.
- Set `EXPO_PUBLIC_API_URL` in the mobile app to the Render service URL.
