import express from "express";
import gameRoutes from "./routes/gameRoutes.js";
import debugRoutes from "./routes/debugRoutes.js";
import { notFound, errorHandler } from "./middleware/errorHandler.js";
import session from "express-session";
import MongoStore from "connect-mongo";
import authRoutes from "./routes/authRoutes.js";
import reservationRoutes from "./routes/reservationRoutes.js";

const app = express();

app.use(express.json({ limit: "100kb" }));                 // read JSON bodies (with a size limit)
if (!process.env.SESSION_SECRET) throw new Error("SESSION_SECRET is not set in .env");

app.use(session({
  name: "sid",
  secret: process.env.SESSION_SECRET,
  resave: false,                      // don't save a session that didn't change
  saveUninitialized: false,           // no session or cookie until something is stored
  store: MongoStore.create({
    mongoUrl: process.env.MONGODB_URI,
    dbName: process.env.DB_NAME || "dicedraw",
    collectionName: "sessions",
    ttl: 7 * 24 * 60 * 60             // 7 days, in seconds
  }),
  cookie: {
    httpOnly: true,                   // JavaScript in the page can't read it
    sameSite: "lax",                  // a basic defence against cross-site requests
    secure: process.env.NODE_ENV === "production",   // HTTPS only when online
    maxAge: 7 * 24 * 60 * 60 * 1000   // 7 days, in milliseconds
  }
}));

app.use("/api/auth",authRoutes)
app.get("/api/health", (req, res) => res.json({ status: "ok" }));
app.use("/api/games", gameRoutes);
if (process.env.NODE_ENV !== "production") app.use("/api/debug", debugRoutes);   // never expose these online
app.use("/api/reservations", reservationRoutes);
app.use(notFound);          // 1. after all routes: anything unmatched is a 404
app.use(errorHandler);      // 2. LAST: every error ends up here

export default app;