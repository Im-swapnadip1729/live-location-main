import {
	doublePrecision,
	pgTable,
	timestamp,
	uuid,
	varchar,
} from "drizzle-orm/pg-core";

import { users } from "./user.js";

const locationHistory = pgTable("location_history", {
	id: uuid("id").primaryKey().defaultRandom(),
	eventId: varchar("event_id", { length: 255 }).notNull().unique(),
	userId: uuid("user_id")
		.notNull()
		.references(() => users.id, { onDelete: "cascade" }),
	lat: doublePrecision("lat").notNull(),
	lng: doublePrecision("lng").notNull(),
	recordedAt: timestamp("recorded_at", { withTimezone: true }).notNull(),
	createdAt: timestamp("created_at", { withTimezone: true })
		.defaultNow()
		.notNull(),
});

export { locationHistory };
