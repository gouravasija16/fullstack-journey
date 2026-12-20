import mongoose from "mongoose";
import { connectDB } from "./db.js";
import Game from "./models/Game.js";
import User from "./models/User.js";
import Reservation from "./models/Reservation.js";
import { games } from "./data/games.js";

try {
  await connectDB();
  await Promise.all([Game.init(), User.init(), Reservation.init()]);   // build indexes first

  await Reservation.deleteMany({});     // clear: reservations first, because they point at the others
  await User.deleteMany({});
  await Game.deleteMany({});

  const savedGames = await Game.insertMany(games);

  const [asha, ravi, meera] = await User.insertMany([
    { name: "Asha",  email: "asha@seed.com",  passwordHash: "not-a-real-hash" },
    { name: "Ravi",  email: "ravi@seed.com",  passwordHash: "not-a-real-hash" },
    { name: "Meera", email: "meera@seed.com", passwordHash: "not-a-real-hash" }
  ]);

  const g = [...savedGames].sort((a, b) => a.title.localeCompare(b.title)).slice(0, 4);   // first 4 games by title
  const d = (s) => new Date(s);
  const res = await Reservation.insertMany([
    { user: asha._id,  game: g[0]._id, startDate: d("2026-10-01"), endDate: d("2026-10-04") },
    { user: ravi._id,  game: g[0]._id, startDate: d("2026-10-02"), endDate: d("2026-10-05") },
    { user: asha._id,  game: g[1]._id, startDate: d("2026-10-02"), endDate: d("2026-10-03") },
    { user: meera._id, game: g[2]._id, startDate: d("2026-10-06"), endDate: d("2026-10-08") },
    { user: asha._id,  game: g[3]._id, startDate: d("2026-10-07"), endDate: d("2026-10-08") }
  ]);

  console.log("Database:", mongoose.connection.name);
  console.log("Games:", savedGames.length, "| Users: 3 | Reservations:", res.length);
} catch (err) {
  console.error("Seed failed:", err.message);
  process.exitCode = 1;
} finally {
  await mongoose.disconnect();
}