import "dotenv/config";
import express from "express";
import { connectDB } from "./db.js";
import { findGames } from "./queries/gameQueries.js";

const app = express();

app.get("/api/games", async (req, res) => {
  try {
    res.status(200).json(await findGames(req.query));
  } catch (err) {
    if (err.status === 400) return res.status(400).json({ error: err.message });
    console.error(err);
    res.status(500).json({ error: "Server error" });
  }
});

await connectDB();
app.listen(process.env.PORT || 3000, () => console.log("Server running"));