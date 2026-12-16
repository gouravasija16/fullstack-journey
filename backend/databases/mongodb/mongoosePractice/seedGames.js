import mongoose from "mongoose";
import { connectDB } from "./db.js";
import Game from "./models/Game.js";

// Replace with your real Dice & Draw games. Keep the same field names.
const games = [
  { title: "Catan",          category: "strategy", minPlayers: 3, maxPlayers: 4,  playTime: 90,  copies: 3, tags: ["trading", "family"] },
  { title: "Uno",            category: "card",     minPlayers: 2, maxPlayers: 10, playTime: 30,  copies: 5 },
  { title: "Chess",          category: "strategy", minPlayers: 2, maxPlayers: 2,  playTime: 60,  copies: 2, tags: ["classic"] },
  { title: "Dixit",          category: "party",    minPlayers: 3, maxPlayers: 6,  playTime: 40,  tags: ["creative"] },
  { title: "Risk",           category: "strategy", minPlayers: 2, maxPlayers: 6,  playTime: 120, tags: ["war"] },
  { title: "Poker",          category: "card",     minPlayers: 2, maxPlayers: 9,  playTime: 60 },
  { title: "Skribbl",        category: "party",    minPlayers: 2, maxPlayers: 12, playTime: 25 },
  { title: "Azul",           category: "family",   minPlayers: 2, maxPlayers: 4,  playTime: 45 },
  { title: "Carcassonne",    category: "family",   minPlayers: 2, maxPlayers: 5,  playTime: 45 },
  { title: "Ticket to Ride", category: "family",   minPlayers: 2, maxPlayers: 5,  playTime: 60 },
  { title: "Pandemic",       category: "strategy", minPlayers: 2, maxPlayers: 4,  playTime: 45 },
  { title: "Codenames",      category: "party",    minPlayers: 4, maxPlayers: 8,  playTime: 15 },
  { title: "Splendor",       category: "strategy", minPlayers: 2, maxPlayers: 4,  playTime: 30 },
  { title: "Monopoly",       category: "family",   minPlayers: 2, maxPlayers: 6,  playTime: 120 },
  { title: "Jenga",          category: "party",    minPlayers: 1, maxPlayers: 8,  playTime: 15 }
];

try {
  await connectDB();
  await Game.deleteMany({});                 // safe to re-run
  const saved = await Game.insertMany(games);   // validates every game first
  console.log("Games saved:", saved.length);     // 15
} catch (err) {
  console.error("Seed failed:", err.message);
} finally {
  await mongoose.disconnect();
}