import "dotenv/config";

import { drizzle } from "drizzle-orm/node-postgres";
import { Pool } from "pg";

import { env } from "../env.js";

const pool = new Pool({ connectionString: env.DATABASE_URL });
const db = drizzle(pool);

async function ensureDatabaseSchema() {
	await pool.query(`CREATE EXTENSION IF NOT EXISTS pgcrypto;`);
	await pool.query(`
		CREATE TABLE IF NOT EXISTS users (
			id uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
			email varchar(255) NOT NULL,
			name varchar(255) NOT NULL,
			google_id varchar(255),
			picture varchar(500),
			email_verified boolean DEFAULT false,
			created_at timestamp DEFAULT now(),
			updated_at timestamp DEFAULT now(),
			CONSTRAINT users_email_unique UNIQUE (email),
			CONSTRAINT users_google_id_unique UNIQUE (google_id)
		);
	`);
	await pool.query(`
		CREATE TABLE IF NOT EXISTS location_history (
			id uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
			event_id varchar(255) NOT NULL UNIQUE,
			user_id uuid NOT NULL REFERENCES users (id) ON DELETE CASCADE,
			lat double precision NOT NULL,
			lng double precision NOT NULL,
			recorded_at timestamptz NOT NULL,
			created_at timestamptz DEFAULT now() NOT NULL
		);
	`);
}

export { db, ensureDatabaseSchema, pool };
