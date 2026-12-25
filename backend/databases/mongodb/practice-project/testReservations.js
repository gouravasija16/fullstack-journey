import "dotenv/config";
import mongoose from "mongoose";
import bcrypt from "bcryptjs";
import { connectDB } from "./db.js";
import User from "./models/User.js";
import Game from "./models/Game.js";
import Reservation from "./models/Reservation.js";

const base = `http://localhost:${process.env.PORT || 3000}`;
let pass = 0, fail = 0;
function check(label, ok, extra = "") {
  ok ? pass++ : fail++;
  console.log(ok ? "PASS" : "FAIL", label, ok ? "" : `\n   ${extra}`);
}

async function call(method, path, { body, cookie } = {}) {
  const headers = {};
  if (body !== undefined) headers["Content-Type"] = "application/json";
  if (cookie) headers["Cookie"] = cookie;
  const res = await fetch(base + path, { method, headers, body: body === undefined ? undefined : JSON.stringify(body) });
  const text = await res.text();
  let json = null;
  try { json = JSON.parse(text); } catch {}
  const setCookie = res.headers.get("set-cookie");
  return { status: res.status, json, text, cookie: setCookie ? setCookie.split(";")[0] : null };
}

function expectErr(label, r, status, part) {
  const ok = r.status === status && typeof r.json?.error === "string" && !("stack" in r.json) && r.json.error.includes(part);
  check(label, ok, `status ${r.status}, body ${r.text.slice(0, 150)}`);
}

const day = (n) => { const d = new Date(); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); };   // today + n days
const sidOf = (cookie) => decodeURIComponent(cookie.split("=")[1]).slice(2).split(".")[0];
const book = (cookie, gameId, startDate, endDate) =>
  call("POST", "/api/reservations", { cookie, body: { gameId: String(gameId), startDate, endDate } });

const stamp = Date.now();
const password = "Password123!";
const NO_ID = "64b7f0c2f1a2b3c4d5e6f701";          // looks valid, but nothing has this id
const sids = [];
const gameIds = [];

async function registerUser(tag) {
  const email = `res-${stamp}-${tag}@test.com`;
  const r = await call("POST", "/api/auth/register", { body: { name: `Res ${tag}`, email, password } });
  if (!r.cookie) throw new Error(`Could not register ${tag}: ${r.text.slice(0, 100)}`);
  sids.push(sidOf(r.cookie));
  return { email, cookie: r.cookie };
}

try {
  await connectDB();
  const sessions = mongoose.connection.collection("sessions");

  const alice = await registerUser("alice");
  const bob = await registerUser("bob");

  const adminEmail = `res-${stamp}-admin@test.com`;
  await User.create({ name: "Res Admin", email: adminEmail, role: "admin", passwordHash: await bcrypt.hash(password, 10) });
  const adminLogin = await call("POST", "/api/auth/login", { body: { email: adminEmail, password } });
  if (!adminLogin.cookie) throw new Error("Admin login failed");
  sids.push(sidOf(adminLogin.cookie));
  const admin = { cookie: adminLogin.cookie };

  const one = await Game.create({ title: `Res Test One ${stamp}`, category: "card", minPlayers: 2, maxPlayers: 4, playTime: 20, copies: 1 });
  const two = await Game.create({ title: `Res Test Two ${stamp}`, category: "card", minPlayers: 2, maxPlayers: 4, playTime: 20, copies: 2 });
  gameIds.push(one._id, two._id);

  // ---- login needed ----
  expectErr("1 book without login", await book(null, one._id, day(10), day(12)), 401, "Login required");
  expectErr("2 /mine without login", await call("GET", "/api/reservations/mine"), 401, "Login required");
  expectErr("3 cancel without login", await call("DELETE", `/api/reservations/${NO_ID}`), 401, "Login required");

  // ---- validation (400) and not found (404) ----
  expectErr("4 invalid game id", await book(alice.cookie, "abc", day(10), day(12)), 400, "Invalid game id");
  expectErr("5 missing game id", await call("POST", "/api/reservations", { cookie: alice.cookie, body: { startDate: day(10), endDate: day(12) } }), 400, "Invalid game id");
  expectErr("6 date in the wrong format", await book(alice.cookie, one._id, "tomorrow", day(12)), 400, "startDate");
  expectErr("7 impossible date", await book(alice.cookie, one._id, "2027-02-31", day(12)), 400, "real date");
  expectErr("8 end before start", await book(alice.cookie, one._id, day(5), day(4)), 400, "after");
  expectErr("9 start in the past", await book(alice.cookie, one._id, day(-1), day(2)), 400, "past");
  expectErr("10 longer than 14 days", await book(alice.cookie, one._id, day(10), day(25)), 400, "at most");
  expectErr("11 body is an array", await call("POST", "/api/reservations", { cookie: alice.cookie, body: [1, 2] }), 400, "Invalid game id");
  expectErr("12 game does not exist", await book(alice.cookie, NO_ID, day(10), day(12)), 404, "Game not found");

  // ---- booking and availability (201 and 409) ----
  let r = await book(alice.cookie, one._id, day(10), day(12));
  const aliceRes = r.json?.id;
  check("13 alice books game one", r.status === 201 && r.json?.game?.title === one.title && r.json.startDate === day(10) && r.json.endDate === day(12), r.text.slice(0, 150));
  if (!aliceRes) throw new Error("Could not create the first reservation, so the rest cannot run");

  expectErr("14 same user, overlapping dates", await book(alice.cookie, one._id, day(11), day(13)), 409, "already have");
  expectErr("15 no copy left for bob", await book(bob.cookie, one._id, day(11), day(13)), 409, "No copy available");

  r = await book(bob.cookie, one._id, day(12), day(14));
  const bobBack = r.json?.id;
  check("16 back-to-back booking is allowed", r.status === 201 && Boolean(bobBack), r.text.slice(0, 150));

  r = await book(bob.cookie, one._id, day(3), day(5));
  check("17 an earlier period that does not overlap", r.status === 201, r.text.slice(0, 150));

  check("18 two-copy game: first booking", (await book(alice.cookie, two._id, day(20), day(22))).status === 201);
  check("19 two-copy game: second booking", (await book(bob.cookie, two._id, day(20), day(22))).status === 201);
  expectErr("20 two-copy game: third booking", await book(admin.cookie, two._id, day(20), day(22)), 409, "No copy available");

  // ---- my bookings ----
  r = await call("GET", "/api/reservations/mine", { cookie: alice.cookie });
  const a = r.json?.reservations;
  check("21 alice's bookings",
    r.status === 200 && a?.length === 2 && a[0].game.title === one.title && a[0].startDate === day(10)
      && a[1].game.title === two.title && a[1].startDate === day(20), r.text.slice(0, 200));

  r = await call("GET", "/api/reservations/mine", { cookie: bob.cookie });
  const b = r.json?.reservations;
  check("22 bob's bookings: sorted, none of alice's",
    r.status === 200 && b?.length === 3 && b.map((x) => x.startDate).join() === [day(3), day(12), day(20)].join(), r.text.slice(0, 200));

  // ---- cancel and ownership ----
  expectErr("23 cancel with a bad id", await call("DELETE", "/api/reservations/abc", { cookie: alice.cookie }), 400, "Invalid reservation id");
  expectErr("24 cancel a reservation that does not exist", await call("DELETE", `/api/reservations/${NO_ID}`, { cookie: alice.cookie }), 404, "not found");
  expectErr("25 bob cannot cancel alice's booking", await call("DELETE", `/api/reservations/${aliceRes}`, { cookie: bob.cookie }), 403, "own");

  r = await call("DELETE", `/api/reservations/${aliceRes}`, { cookie: alice.cookie });
  check("26 alice cancels her own booking", r.status === 204, r.text);

  r = await book(bob.cookie, one._id, day(10), day(12));
  check("27 the freed dates can be booked again", r.status === 201, r.text.slice(0, 150));

  r = await call("DELETE", `/api/reservations/${bobBack}`, { cookie: admin.cookie });
  check("28 an admin can cancel anyone's booking", r.status === 204, r.text);

  expectErr("29 cancelling the same booking twice", await call("DELETE", `/api/reservations/${bobBack}`, { cookie: admin.cookie }), 404, "not found");

  r = await call("GET", "/api/games");
  check("30 the server is still fine", r.status === 200, r.text.slice(0, 100));

  console.log(`\n${pass} passed, ${fail} failed`);
} catch (err) {
  console.error("Test script failed (is the server running?):", err.message);
} finally {
  await Reservation.deleteMany({ game: { $in: gameIds } });
  await Game.deleteMany({ _id: { $in: gameIds } });
  await User.deleteMany({ email: /^res-\d+-(alice|bob|admin)@test\.com$/ });
  await mongoose.connection.collection("sessions").deleteMany({ _id: { $in: sids } });
  await mongoose.disconnect();
}