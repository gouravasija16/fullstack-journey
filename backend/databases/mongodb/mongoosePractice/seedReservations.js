import mongoose from "mongoose";
import { connectDB } from "./db.js";
import Game from "./models/Game.js";
import User from "./models/User.js";
import Reservation from "./models/Reservation.js";

try {
  await connectDB();

  // Needs the games from seedGames.js
  const games = await Game.find({ title: { $in: ["Catan", "Uno", "Chess", "Poker"] } });
  if (games.length < 4) throw new Error("Run seedGames.js first");
  const gid = Object.fromEntries(games.map(g => [g.title, g._id]));    // { Catan: ObjectId, ... }

  // Give three games a cover path, so populate has something to show
  await Game.updateOne({ title: "Catan" }, { cover: "/images/catan.jpg" });
  await Game.updateOne({ title: "Uno" },   { cover: "/images/uno.jpg" });
  await Game.updateOne({ title: "Chess" }, { cover: "/images/chess.jpg" });

  // Clean old seed data (safe to re-run)
  await Reservation.deleteMany({});
  await User.deleteMany({ email: /@seed\.com$/ });

  const [asha, ravi, meera] = await User.insertMany([
    { name: "Asha",  email: "asha@seed.com",  passwordHash: "placeholder" },
    { name: "Ravi",  email: "ravi@seed.com",  passwordHash: "placeholder" },
    { name: "Meera", email: "meera@seed.com", passwordHash: "placeholder" }
  ]);

  const d = (s) => new Date(s);
  const saved = await Reservation.insertMany([
    { user: asha._id,  game: gid.Catan, startDate: d("2026-10-01"), endDate: d("2026-10-04") },
    { user: ravi._id,  game: gid.Catan, startDate: d("2026-10-02"), endDate: d("2026-10-05") },
    { user: asha._id,  game: gid.Uno,   startDate: d("2026-10-02"), endDate: d("2026-10-03") },
    { user: meera._id, game: gid.Chess, startDate: d("2026-10-06"), endDate: d("2026-10-08") },
    { user: asha._id,  game: gid.Poker, startDate: d("2026-10-07"), endDate: d("2026-10-08") }
  ]);
  console.log("Reservations saved:", saved.length);    // 5
} catch (err) {
  console.error("Seed failed:", err.message);
} finally {
  await mongoose.disconnect();
}