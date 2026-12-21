import express from "express";
import gameRoutes from "./routes/gameRoutes.js";
import debugRoutes from "./routes/debugRoutes.js";
import { notFound, errorHandler } from "./middleware/errorHandler.js";

const app = express();

app.use(express.json({ limit: "100kb" }));                 // read JSON bodies (with a size limit)

app.get("/api/health", (req, res) => res.json({ status: "ok" }));
app.use("/api/games", gameRoutes);
if (process.env.NODE_ENV !== "production") app.use("/api/debug", debugRoutes);   // never expose these online

app.use(notFound);          // 1. after all routes: anything unmatched is a 404
app.use(errorHandler);      // 2. LAST: every error ends up here

export default app;