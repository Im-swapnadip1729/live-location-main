import { eq } from "drizzle-orm";
import type { Profile } from "passport-google-oauth20";

import { db } from "../../shared/db/index.js";
import { users } from "../../shared/db/schema/user.js";

type AuthenticatedUser = {
	id: string;
	email: string;
	name: string;
	googleId: string | null;
	picture: string | null;
	emailVerified: boolean | null;
};

function toAuthenticatedUser(
	user: typeof users.$inferSelect,
): AuthenticatedUser {
	return {
		id: user.id,
		email: user.email,
		name: user.name,
		googleId: user.googleId ?? null,
		picture: user.picture ?? null,
		emailVerified: user.emailVerified ?? null,
	};
}

async function findUserById(userId: string) {
	const [user] = await db
		.select()
		.from(users)
		.where(eq(users.id, userId))
		.limit(1);
	return user ? toAuthenticatedUser(user) : null;
}

async function upsertGoogleUser(profile: Profile) {
	const email = profile.emails?.[0]?.value;
	if (!email) {
		throw new Error("Google profile did not include an email address");
	}

	const userName = profile.displayName || profile.name?.givenName || email;
	const picture = profile.photos?.[0]?.value ?? null;
	const emailVerified = profile.emails?.[0]?.verified ?? false;

	const [user] = await db
		.insert(users)
		.values({
			email,
			name: userName,
			googleId: profile.id,
			picture,
			emailVerified,
		})
		.onConflictDoUpdate({
			target: users.googleId,
			set: {
				email,
				name: userName,
				picture,
				emailVerified,
			},
		})
		.returning();

	if (!user) {
		throw new Error("Unable to create or update Google user");
	}

	return toAuthenticatedUser(user);
}

export type { AuthenticatedUser };
export { findUserById, upsertGoogleUser };
