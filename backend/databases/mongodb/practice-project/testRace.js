import "dotenv/config";
import mongoose from "mongoose";
import { connectDB } from "./db.js";
import User from "./models/User.js";
import Game from "./models/Game.js";
import Reservation from "./models/Reservation.js";

const base = `http://localhost:${process.env.PORT || 3000}`;
const USERS = 5;       // simultaneous bookers
const ROUNDS = 5;      // how many times to repeat the race
const stamp = Date.now();
const password = "Password123!";
const sids = [];
const gameIds = [];

let pass = 0, fail = 0;
function check(label, ok, extra = "") {
  ok ? pass++ : fail++;
  console.log(ok ? "PASS" : "FAIL", label, ok ? "" : `\n   ${extra}`);
}

const day = (n) => { const d = new Date(); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); };
const sidOf = (cookie) => decodeURIComponent(cookie.split("=")[1]).slice(2).split(".")[0];

async function registerUser(i) {
  const res = await fetch(base + "/api/auth/register", {
    method: "POST", headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ name: `Race ${i}`, email: `race-${stamp}-${i}@test.com`, password })
  });
  const cookie = res.headers.get("set-cookie")?.split(";")[0];
  if (!cookie) throw new Error(`Could not register user ${i}: ${await res.text()}`);
  sids.push(sidOf(cookie));
  return cookie;
}

async function book(cookie, gameId, startDate, endDate) {
  const res = await fetch(base + "/api/reservations", {
    method: "POST", headers: { "Content-Type": "application/json", Cookie: cookie },
    body: JSON.stringify({ gameId: String(gameId), startDate, endDate })
  });
  return { status: res.status };
}

const count = (results, code) => results.filter((r) => r.status === code).length;
const others = (results) => results.filter((r) => r.status !== 201 && r.status !== 409).map((r) => r.status);

try {
  await connectDB();

  const cookies = [];
  for (let i = 1; i <= USERS; i++) cookies.push(await registerUser(i));   // one at a time: bcrypt is slow

  // ---- A: five people, one copy, all at the same moment ----
  for (let round = 1; round <= ROUNDS; round++) {
    const game = await Game.create({ title: `Race ${stamp} r${round}`, category: "card", minPlayers: 2, maxPlayers: 4, playTime: 20, copies: 1 });
    gameIds.push(game._id);

    const results = await Promise.all(cookies.map((c) => book(c, game._id, day(10), day(12))));   // all requests start together
    const saved = await Reservation.countDocuments({ game: game._id });

    console.log(`round ${round}: ${count(results, 201)} booked, ${count(results, 409)} refused, other: [${others(results)}], saved in the database: ${saved}`);
    check(`A${round} exactly one winner for one copy`,
      count(results, 201) === 1 && count(results, 409) === USERS - 1 && others(results).length === 0 && saved === 1,
      `${count(results, 201)} booked, ${saved} saved`);
  }

  // ---- B: two copies, five people: exactly two should win ----
  const two = await Game.create({ title: `Race ${stamp} two`, category: "card", minPlayers: 2, maxPlayers: 4, playTime: 20, copies: 2 });
  gameIds.push(two._id);
  let results = await Promise.all(cookies.map((c) => book(c, two._id, day(10), day(12))));
  check("B two copies: exactly two winners", count(results, 201) === 2 && others(results).length === 0 && (await Reservation.countDocuments({ game: two._id })) === 2,
    `${count(results, 201)} booked`);

  // ---- C: one user double-clicks (3 identical requests at once) ----
  const dbl = await Game.create({ title: `Race ${stamp} dbl`, category: "card", minPlayers: 2, maxPlayers: 4, playTime: 20, copies: 2 });
  gameIds.push(dbl._id);
  results = await Promise.all([0, 1, 2].map(() => book(cookies[0], dbl._id, day(10), day(12))));
  check("C double-click by one user: exactly one booking", count(results, 201) === 1 && (await Reservation.countDocuments({ game: dbl._id })) === 1,
    `${count(results, 201)} booked`);

  // ---- D: the server survived ----
  const health = await fetch(base + "/api/games");
  check("D server still fine", health.status === 200);

  console.log(`\n${pass} passed, ${fail} failed`);
} catch (err) {
  console.error("Test script failed (is the server running?):", err.message);
} finally {
  await Reservation.deleteMany({ game: { $in: gameIds } });
  await Game.deleteMany({ _id: { $in: gameIds } });
  await User.deleteMany({ email: /^race-\d+-\d+@test\.com$/ });
  await mongoose.connection.collection("sessions").deleteMany({ _id: { $in: sids } });
  await mongoose.disconnect();
}