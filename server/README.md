# SignalSpend Plaid Server (example)

This is a minimal Express template showing how to create a Plaid link token and exchange a public token for an access token. It uses Postgres for users, Plaid items, and stored transactions.

Steps to run:

1. Copy `.env.example` to `.env` and fill `PLAID_CLIENT_ID`, `PLAID_SECRET`, `PLAID_ENV`, and `DATABASE_URL`.
2. Install dependencies and start:

```bash
cd server
npm install
npm start
```

3. Use the `/create_link_token` endpoint from your client to get a `link_token`, open Plaid Link, then POST the returned `public_token` to `/exchange_public_token` to exchange for an `access_token`.

Security note: never expose `PLAID_SECRET` or `access_token` in the client. Store them server-side and use them to fetch transactions for users.

Encrypted storage and API key
--------------------------------

This template includes simple encrypted server-side storage of Plaid `access_token`s.

- Set `MASTER_KEY` in your `.env` to a strong secret (32+ bytes). This key is used to AES-256-GCM encrypt access tokens at rest.
- Set `SERVER_API_KEY` to a value the client will present in `x-api-key` when asking the server to store or fetch transactions.
- On Render, set `DATABASE_SSL=true` for managed Postgres.

Flow example (secure):

1. Client requests `/create_link_token` and opens Plaid Link.
2. After Link returns a `public_token`, the client POSTs `{ public_token, user_id }` to `/exchange_public_token` with header `x-api-key: <SERVER_API_KEY>`.
3. Server exchanges `public_token` for `access_token`, encrypts it with `MASTER_KEY`, and stores it keyed by `user_id`.
4. When the client wants fresh transactions, it calls `/fetch_transactions` POST `{ user_id, start_date, end_date }` with header `x-api-key`.
5. Server decrypts the stored `access_token`, calls Plaid `transactionsGet`, and returns transactions to client.

Important: in production you should authenticate users properly (JWT/session), bind stored tokens to authenticated user records, rotate `MASTER_KEY` carefully, and run the server behind TLS.

Production hardening checklist
-----------------------------

- Run the server behind TLS (use a managed load balancer or reverse proxy with HTTPS). The example server does not terminate TLS.
- Store `MASTER_KEY`, `JWT_SECRET`, and `PLAID_SECRET` in a secret manager (AWS Secrets Manager, HashiCorp Vault, etc.) — do not keep them in plain `.env` in production.
- Use strong `JWT_SECRET` and rotate keys if needed. Consider short JWT expiration and refresh tokens.
- Add rate limiting and brute-force protection (this example includes basic `express-rate-limit`).
- Limit API access to known clients and consider client attestation for sensitive flows.
- Log security-relevant events to a secure centralized log and monitor for anomalies. The server writes `logs/errors.log` in this template for demonstration.
- Use a managed Postgres instance for production deployments (Render, AWS RDS, etc.).
- Apply least privilege to any cloud resources, use network security controls, and run regular key rotations and audits.
