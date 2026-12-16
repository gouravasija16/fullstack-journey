import mongoose from "mongoose";
import { connectDB } from "./db.js";
import Game from "./models/Game.js";
import User from "./models/User.js";

function show(label, err) {
  if (err.name === "ValidationError") {
    const msgs = Object.values(err.errors).map(e => e.message);   // one message per bad field
    console.log("REJECTED  ", label, "->", msgs.join(" | "));
  } else {
    console.log("DB ERROR  ", label, "-> code", err.code, "-", err.message.slice(0, 60));
  }
}

async function attempt(label, fn) {
  try {
    const doc = await fn();
    console.log("SAVED     ", label, doc?.createdAt ? "(createdAt set)" : "");
  } catch (err) {
    show(label, err);
  }
}

try {
  await connectDB();
  await User.init();                       // makes sure the unique index exists before testing duplicates

  // ---- Game tests ----
  await attempt("G1 min 5, max 2",
    () => Game.create({ title: "T-G1", category: "card", minPlayers: 5, maxPlayers: 2, playTime: 30 }));
  await attempt("G2 valid game",
    () => Game.create({ title: "T-G2", category: "card", minPlayers: 2, maxPlayers: 4, playTime: 30 }));

  // ---- User tests ----
  await attempt("U1 valid user",
    () => User.create({ name: "Asha", email: "asha@test.com", passwordHash: "x" }));
  await attempt("U2 same email again",
    () => User.create({ name: "Asha 2", email: "asha@test.com", passwordHash: "x" }));
  await attempt("U3 same email, different case",
    () => User.create({ name: "Asha 3", email: "ASHA@Test.com", passwordHash: "x" }));
  await attempt("U4 bad email",
    () => User.create({ name: "Ravi", email: "not-an-email", passwordHash: "x" }));
  await attempt("U5 missing name",
    () => User.create({ email: "ravi@test.com", passwordHash: "x" }));
  await attempt("U6 bad role",
    () => User.create({ name: "Ravi", email: "ravi@test.com", passwordHash: "x", role: "boss" }));

  // ---- Update test: validators do NOT run by default ----
  const g = await Game.findOne({ title: "T-G2" });
  await attempt("G3 update playTime to 0 (no runValidators)",
    () => Game.findByIdAndUpdate(g._id, { playTime: 0 }));
  await attempt("G4 update playTime to 0 (runValidators: true)",
    () => Game.findByIdAndUpdate(g._id, { playTime: 0 }, { runValidators: true }));
} catch (err) {
  console.error("Test script failed:", err.message);
} finally {
  await Game.deleteMany({ title: /^T-G/ });          // clean up test data
  await User.deleteMany({ email: /@test\.com$/ });
  await mongoose.disconnect();
}