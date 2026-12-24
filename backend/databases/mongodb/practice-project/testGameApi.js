import "dotenv/config";
import mongoose from "mongoose";
import { connectDB } from "./db.js";
import Reservation from "./models/Reservation.js";
import bcrypt from "bcryptjs";
import User from "./models/User.js"

const base = `http://localhost:${process.env.PORT || 3000}`;
let KEY;              // now holds the admin's session cookie
let adminEmail;

let pass = 0, fail = 0;
function check(label, ok, extra = "") {
  ok ? pass++ : fail++;
  console.log(ok ? "PASS" : "FAIL", label, ok ? "" : `\n   ${extra}`);
}

async function call(method, path, { body, key } = {}) {
  const headers = {};
  if (body !== undefined) headers["Content-Type"] = "application/json";
  if (key) headers["Cookie"] = key;
  const res = await fetch(base + path, {
    method, headers, body: body === undefined ? undefined : JSON.stringify(body)
  });
  const text = await res.text();
  let json = null;
  try { json = JSON.parse(text); } catch {}
  return { status: res.status, json, text };
}

function expectErr(label, r, status, part) {
  const ok = r.status === status && typeof r.json?.error === "string"
    && !("stack" in r.json) && r.json.error.includes(part);
  check(label, ok, `status ${r.status}, body ${r.text.slice(0, 150)}`);
}

const goodGame = { title: "API Test Game", category: "card", minPlayers: 2, maxPlayers: 4, playTime: 20 };
const createdIds = [];
const MISSING = "64b7f0c2f1a2b3c4d5e6f701";      // a valid-looking id that doesn't exist

try {
  await connectDB();
  adminEmail = `gameapi-admin-${Date.now()}@test.com`;
await User.create({ name: "Test Admin", email: adminEmail, role: "admin", passwordHash: await bcrypt.hash("Password123!", 10) });
const loginRes = await fetch(base + "/api/auth/login", {
  method: "POST", headers: { "Content-Type": "application/json" },
  body: JSON.stringify({ email: adminEmail, password: "Password123!" })
});
KEY = loginRes.headers.get("set-cookie")?.split(";")[0];
if (!KEY) throw new Error("Admin login failed, so the game API tests cannot run");

  // ---- create ----
  expectErr("1 create without a login required", await call("POST", "/api/games", { body: goodGame }), 401, "login required");
  expectErr("2 create with a wrong login required", await call("POST", "/api/games", { body: goodGame, key: "wrong" }), 401, "key");

  let r = await call("POST", "/api/games", { body: goodGame, key: KEY });
  check("3 create a game (201, defaults applied)",
    r.status === 201 && r.json?._id && r.json.title === "API Test Game" && r.json.copies === 1 && Array.isArray(r.json.tags),
    r.text.slice(0, 150));
  const id = r.json?._id;
  if (!id) throw new Error("Could not create the test game, so the rest of the tests cannot run");
  createdIds.push(id);

  r = await call("POST", "/api/games", { body: { title: "Only title" }, key: KEY });
  expectErr("4 missing fields", r, 400, "Validation");
  check("4b lists the bad fields", Array.isArray(r.json?.details) && r.json.details.length >= 3, r.text.slice(0, 150));

  expectErr("5 bad category", await call("POST", "/api/games", { body: { ...goodGame, category: "sports" }, key: KEY }), 400, "Validation");
  expectErr("6 min greater than max", await call("POST", "/api/games", { body: { ...goodGame, minPlayers: 6, maxPlayers: 2 }, key: KEY }), 400, "Validation");

  r = await call("POST", "/api/games", { body: { ...goodGame, title: "API Test Extra", hacked: true, role: "admin" }, key: KEY });
  check("7 extra fields are ignored", r.status === 201 && !("hacked" in r.json) && !("role" in r.json), r.text.slice(0, 150));
  if (r.json?._id) createdIds.push(r.json._id);

  expectErr("8 body is an array", await call("POST", "/api/games", { body: [goodGame], key: KEY }), 400, "object");

  // ---- read and update ----
  check("9 read the new game", (await call("GET", `/api/games/${id}`)).status === 200);

  r = await call("PUT", `/api/games/${id}`, { body: { playTime: 25 }, key: KEY });
  check("10 update playTime", r.status === 200 && r.json?.playTime === 25 && r.json.title === "API Test Game", r.text.slice(0, 150));

  expectErr("11 min above max on update", await call("PUT", `/api/games/${id}`, { body: { minPlayers: 10 }, key: KEY }), 400, "minPlayers");
  expectErr("12 empty update", await call("PUT", `/api/games/${id}`, { body: {}, key: KEY }), 400, "No valid fields");
  expectErr("13 only unknown fields", await call("PUT", `/api/games/${id}`, { body: { hacked: true }, key: KEY }), 400, "No valid fields");
  expectErr("14 update with a bad id", await call("PUT", "/api/games/abc", { body: { playTime: 5 }, key: KEY }), 400, "Invalid");
  expectErr("15 update a missing game", await call("PUT", `/api/games/${MISSING}`, { body: { playTime: 5 }, key: KEY }), 404, "not found");
  expectErr("16 update without a key", await call("PUT", `/api/games/${id}`, { body: { playTime: 5 } }), 401, "login required");

  // ---- delete ----
  expectErr("17 delete without a key", await call("DELETE", `/api/games/${id}`), 401, "login required");
  expectErr("18 delete with a bad id", await call("DELETE", "/api/games/abc", { key: KEY }), 400, "Invalid");
  expectErr("19 delete a missing game", await call("DELETE", `/api/games/${MISSING}`, { key: KEY }), 404, "not found");

  // a game with a reservation cannot be deleted (a fake user id is fine: MongoDB has no foreign keys)
  const resv = await Reservation.create({
    user: new mongoose.Types.ObjectId(), game: id,
    startDate: new Date("2030-01-01"), endDate: new Date("2030-01-02")
  });
  expectErr("20 delete a game that has reservations", await call("DELETE", `/api/games/${id}`, { key: KEY }), 409, "reservations");
  await Reservation.deleteOne({ _id: resv._id });

  r = await call("DELETE", `/api/games/${id}`, { key: KEY });
  check("21 delete the game (204)", r.status === 204, r.text);
  createdIds.splice(createdIds.indexOf(id), 1);

  expectErr("22 the deleted game is gone", await call("GET", `/api/games/${id}`), 404, "not found");

  r = await call("GET", "/api/games");
  check("23 the list still works", r.status === 200 && r.json?.total >= 1, r.text.slice(0, 100));

  console.log(`\n${pass} passed, ${fail} failed`);
} catch (err) {
  console.error("Test script failed (is the server running?):", err.message);
} finally {
  for (const gid of createdIds) await call("DELETE", `/api/games/${gid}`, { key: KEY }); 
    // clean up leftovers
    await User.deleteMany({ email: /^gameapi-admin-\d+@test\.com$/ });
  await mongoose.disconnect();
}