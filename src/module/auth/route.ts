import express from "express";
import { AuthController } from "./controller.js";

const authRouter: express.Router = express.Router();

authRouter.get("/google", AuthController.googleLogin);
authRouter.get("/google/callback", AuthController.googleCallback);
authRouter.get("/me", AuthController.me);
authRouter.post("/logout", AuthController.logout);

export { authRouter };
