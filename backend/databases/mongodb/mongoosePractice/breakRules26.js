import mongoose from "mongoose";
import { connectDB } from "./db.js";
import User from "./models/User.js";
import Game from "./models/Game.js";                  // import it, so Mongoose knows the "Game" model
import Reservation from "./models/Reservation.js";

const asha = await User.findOne({ email: "asha@seed.com" });
const tests = [
  ["R1 end before start", () => Reservation.create({ user: asha._id, game: new mongoose.Types.ObjectId(), startDate: new Date("2026-10-10"), endDate: new Date("2026-10-09") })],
  ["R2 missing game",     () => Reservation.create({ user: asha._id, startDate: new Date("2026-10-10"), endDate: new Date("2026-10-11") })],
  ["R3 bad id text",      () => Reservation.create({ user: asha._id, game: "abc", startDate: new Date("2026-10-10"), endDate: new Date("2026-10-11") })],
  ["R4 game that doesn't exist", () => Reservation.create({ user: asha._id, game: new mongoose.Types.ObjectId(), startDate: new Date("2026-10-10"), endDate: new Date("2026-10-11") })]
];
for (const [label, fn] of tests) {
  try { await fn(); console.log("SAVED    ", label); }
  catch (err) { console.log("REJECTED ", label, "->", err.message.slice(0, 80)); }
}
// R4 saved a "ghost" reservation. Populate it:
const ghost = await Reservation.findOne({ user: asha._id }).sort({ createdAt: -1 }).populate("game");
console.log("Ghost game:", ghost.game);                 // null
await Reservation.deleteMany({ user: asha._id, startDate: new Date("2026-10-10") });   // clean up