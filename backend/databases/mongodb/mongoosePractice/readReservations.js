import mongoose from "mongoose";
import { connectDB } from "./db.js";
import User from "./models/User.js";
import Game from "./models/Game.js";                  // import it, so Mongoose knows the "Game" model
import Reservation from "./models/Reservation.js";

try {
  await connectDB();
  const asha = await User.findOne({ email: "asha@seed.com" });

  // 1. Without populate: only ids
  const raw = await Reservation.find({ user: asha._id }).sort({ startDate: 1 }).lean();
  console.log("1 raw:", raw[0]);

  // 2. With populate: the whole game document
  const full = await Reservation.find({ user: asha._id }).sort({ startDate: 1 }).populate("game").lean();
  console.log("2 populated:", full[0].game);

  // 3. "My bookings": only the game fields you need
  const mine = await Reservation.find({ user: asha._id })
    .sort({ startDate: 1 })
    .populate("game", "title cover")                  // second argument = fields to keep
    .lean();
  console.log("3 my bookings:");
  mine.forEach(r => console.log("  ", r.game.title, "|", r.game.cover || "(no cover)", "|", r.startDate.toISOString().slice(0, 10)));

  // 4. Two references at once: all bookings for Catan, with user and game
  const catan = await Game.findOne({ title: "Catan" });
  const forCatan = await Reservation.find({ game: catan._id })
    .populate("user", "name email")
    .populate("game", "title")
    .lean();
  console.log("4 Catan bookings:", forCatan.map(r => `${r.user.name} -> ${r.game.title}`));
} catch (err) {
  console.error(err.message);
} finally {
  await mongoose.disconnect();
}