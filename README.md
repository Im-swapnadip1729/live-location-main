
# Live Location

<p align="center">
  <img src="assets/demo.jpeg" alt="Live Location demo" />
</p>

Live Location is a real-time location sharing demo built with Node.js, Express, Socket.IO, Kafka, PostgreSQL, and Google OAuth. It lets authenticated users share their live position on a map while other users can view the latest public locations in real time.

## Features

- Google OAuth sign-in for authenticated location sharing
- Real-time map updates through Socket.IO
- Browser-based geolocation streaming every 10 seconds
- Kafka-based event processing for scalable location handling
- PostgreSQL-backed location history storage
- Clean, modern single-page map experience

## Tech Stack

- Runtime: Node.js + TypeScript
- Web server: Express
- Real-time communication: Socket.IO
- Messaging: Kafka
- Database: PostgreSQL + Drizzle ORM
- Authentication: Passport.js with Google OAuth 2.0

## Project Structure

- src/app.ts - Express app setup
- src/index.ts - Application entry point
- src/module/auth - Authentication routes, controller, and service
- src/shared - Shared helpers for env, Kafka, sessions, sockets, and logging
- public/index.html - Frontend map UI and client-side logic
- drizzle - Database schema and migrations

## Prerequisites

Before running the app, make sure you have:

- Node.js 20+
- pnpm
- Docker Desktop (for PostgreSQL and Kafka)
- A Google Cloud project with OAuth credentials

## Getting Started

1. Install dependencies:

```bash
pnpm install
```

2. Create a environment file:

```bash
cp .env.example .env
```

3. Fill in the required values in .env:

- GOOGLE_CLIENT_ID
- GOOGLE_CLIENT_SECRET
- SESSION_SECRET
- DATABASE_URL
- APP_URL

4. Start the supporting services:

```bash
pnpm db:up
```

This starts:
- PostgreSQL on port 5432
- Kafka on port 9092

5. Generate and apply migrations if needed:

```bash
pnpm db:generate
pnpm db:migrate
```

6. Run the development server:

```bash
pnpm dev
```

The app will be available at:

```text
http://localhost:3000
```

## Google OAuth Setup

Create an OAuth 2.0 Client ID in Google Cloud Console and configure:

- Authorized redirect URI:

```text
http://localhost:3000/auth/google/callback
```

Then set the credentials in your .env file.

## Environment Variables

The app uses the following environment variables:

- PORT - server port (default: 3000)
- DATABASE_URL - PostgreSQL connection string
- SESSION_SECRET - session signing secret
- APP_URL - application base URL
- GOOGLE_CLIENT_ID - Google OAuth client ID
- GOOGLE_CLIENT_SECRET - Google OAuth client secret
- GOOGLE_CALLBACK_URL - Google OAuth callback URL
- KAFKA_BROKERS - Kafka broker list
- KAFKA_TOPIC - Kafka topic for location events

## Development Workflow

- Run the TypeScript build:

```bash
pnpm build
```

- Run formatting and lint checks:

```bash
pnpm lint
pnpm format
```

## Notes

- Location sharing starts only after the user is authenticated.
- Browser updates are emitted every 10 seconds.
- Duplicate event IDs are ignored during history processing.

## License

This project is licensed under the ISC license.
