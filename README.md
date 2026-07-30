


# Live Location

<p align="center">
   <img src="assets/demo.jpeg" alt="Live Location demo" />
</p>

A Node.js, Express, Socket.IO, Kafka, and PostgreSQL live location app with Google OIDC login.

## What it does

- Signs users in with Google OIDC / OAuth 2.0.
- Restricts location sharing to authenticated users.
- Sends location updates on a 10-second interval from the browser.
- Publishes location batches to Kafka.
- Consumes Kafka location events for live map updates.
- Stores location history in PostgreSQL.

## Setup

1. Copy `.env.example` to `.env` and set:
   - `GOOGLE_CLIENT_ID`
   - `GOOGLE_CLIENT_SECRET`
   - `SESSION_SECRET`
   - `DATABASE_URL`
2. Start PostgreSQL and Kafka:

```bash
pnpm db:up
```

3. Generate migrations if needed:

```bash
pnpm db:generate
```

4. Run the app:

```bash
pnpm dev
```

## Google OIDC

Create an OAuth 2.0 client in Google Cloud Console and set the callback URL to:

```text
http://localhost:3000/auth/google/callback
```

## Notes

- The frontend only starts location sharing after `/api/v1/auth/me` confirms the user is logged in.
- Kafka batches are flushed every 10 seconds.
- Duplicate event IDs are ignored when processing location history.
