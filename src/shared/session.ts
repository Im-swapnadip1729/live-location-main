import connectPgSimple from "connect-pg-simple";
import session from "express-session";

import { pool } from "./db/index.js";
import { env } from "./env.js";

const PgSession = connectPgSimple(session);

const sessionStore = new PgSession({
	pool,
	createTableIfMissing: true,
});

const sessionMiddleware: ReturnType<typeof session> = session({
	store: sessionStore,
	secret: env.SESSION_SECRET,
	resave: false,
	saveUninitialized: false,
	cookie: {
		httpOnly: true,
		sameSite: "lax",
		secure: env.NODE_ENV === "production",
		maxAge: 1000 * 60 * 60 * 24 * 7,
	},
});

export { sessionMiddleware, sessionStore };
