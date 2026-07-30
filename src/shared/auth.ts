import passport from "passport";
import { Strategy as GoogleStrategy } from "passport-google-oauth20";
import {
	type AuthenticatedUser,
	findUserById,
	upsertGoogleUser,
} from "../module/auth/service.js";
import { env } from "./env.js";

const googleAuthConfigured =
	env.GOOGLE_CLIENT_ID.length > 0 && env.GOOGLE_CLIENT_SECRET.length > 0;

if (googleAuthConfigured) {
	passport.use(
		new GoogleStrategy(
			{
				clientID: env.GOOGLE_CLIENT_ID,
				clientSecret: env.GOOGLE_CLIENT_SECRET,
				callbackURL: env.GOOGLE_CALLBACK_URL,
			},
			async (_accessToken, _refreshToken, profile, done) => {
				try {
					const user = await upsertGoogleUser(profile);
					done(null, user);
				} catch (error) {
					done(error as Error);
				}
			},
		),
	);
}

passport.serializeUser((user: Express.User, done) => {
	const authenticatedUser = user as AuthenticatedUser;
	done(null, authenticatedUser.id);
});

passport.deserializeUser(async (userId: string, done) => {
	try {
		const user = await findUserById(userId);
		done(null, user ?? false);
	} catch (error) {
		done(error as Error);
	}
});

function hasGoogleAuthConfig() {
	return googleAuthConfigured;
}

export { hasGoogleAuthConfig, passport };
