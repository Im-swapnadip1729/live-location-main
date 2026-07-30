import express from "express";
import passport from "passport";

import { authRouter } from "./module/auth/route.js";
import { sessionMiddleware } from "./shared/session.js";

const app: express.Application = express();

app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(express.static("public"));
app.use(sessionMiddleware);
app.use(passport.initialize());
app.use(passport.session());

app.use("/auth", authRouter);
app.use("/api/v1/auth", authRouter);

app.use("/", (req, res) => {
	res.sendFile("index.html", { root: "public" });
});

export { app };
