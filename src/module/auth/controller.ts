import type { NextFunction, Request, Response } from "express";
import passport from "passport";
import { hasGoogleAuthConfig } from "../../shared/auth.js";
import { env } from "../../shared/env.js";

class AuthController {
	static googleLogin(_req: Request, res: Response, next: NextFunction) {
		if (!hasGoogleAuthConfig()) {
			res
				.status(503)
				.json({ message: "Google authentication is not configured" });
			return;
		}

		return passport.authenticate("google", {
			scope: ["profile", "email"],
			prompt: "select_account",
		})(_req, res, next);
	}

	static googleCallback(req: Request, res: Response, next: NextFunction) {
		if (!hasGoogleAuthConfig()) {
			res
				.status(503)
				.json({ message: "Google authentication is not configured" });
			return;
		}

		return passport.authenticate("google", {
			failureRedirect: "/?auth=failed",
		})(req, res, () => {
			res.redirect(env.APP_URL);
		});
	}

	static me(req: Request, res: Response) {
		if (!req.isAuthenticated() || !req.user) {
			res.status(401).json({ user: null });
			return;
		}

		res.json({ user: req.user });
	}

	static logout(req: Request, res: Response, next: NextFunction) {
		req.logout((error) => {
			if (error) {
				next(error);
				return;
			}

			req.session.destroy(() => {
				res.clearCookie("connect.sid");
				res.redirect(env.APP_URL);
			});
		});
	}
}

export { AuthController };
