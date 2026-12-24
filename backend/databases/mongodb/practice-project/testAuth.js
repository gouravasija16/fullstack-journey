import "dotenv/config";
import mongoose from "mongoose";
import { connectDB } from "./db.js";
import User from "./models/User.js";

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
  return { status: res.status, json, text, setCookie, cookie: setCookie ? setCookie.split(";")[0] : null };
}

function expectErr(label, r, status, part) {
  const ok = r.status === status && typeof r.json?.error === "string" && !("stack" in r.json) && r.json.error.includes(part);
  check(label, ok, `status ${r.status}, body ${r.text.slice(0, 150)}`);
}

const sidOf = (cookie) => decodeURIComponent(cookie.split("=")[1]).slice(2).split(".")[0];   // "s:<id>.<signature>" -> <id>

const stamp = Date.now();
const email = `auth-${stamp}@test.com`;
const email2 = `auth-${stamp}-b@test.com`;
const password = "Password123!";
const sids = [];

try {
  await connectDB();
  const sessions = mongoose.connection.collection("sessions");

  // ---- input checks ----
  expectErr("1 password too short", await call("POST", "/api/auth/register", { body: { name: "Tester", email, password: "short" } }), 400, "Password");
  expectErr("2 password over 72 bytes", await call("POST", "/api/auth/register", { body: { name: "Tester", email, password: "a".repeat(73) } }), 400, "Password");
  expectErr("3 missing name", await call("POST", "/api/auth/register", { body: { email, password } }), 400, "name");
  expectErr("4 bad email", await call("POST", "/api/auth/register", { body: { name: "Tester", email: "nope", password } }), 400, "Validation");

  // ---- register ----
  let r = await call("POST", "/api/auth/register", { body: { name: "Tester", email, password } });
  const regCookie = r.cookie;
  check("5 register ok",
    r.status === 201 && r.json?.user?.email === email && r.json.user.role === "user" && !("passwordHash" in r.json.user)
      && regCookie && r.setCookie.includes("HttpOnly"), r.text.slice(0, 150));
  if (!regCookie) throw new Error("Register failed, so the other tests cannot run");
  sids.push(sidOf(regCookie));

  r = await call("POST", "/api/auth/register", { body: { name: "Sneaky", email: email2, password, role: "admin" } });
  check("6 role in the body is ignored", r.status === 201 && r.json?.user?.role === "user", r.text.slice(0, 150));
  if (r.cookie) sids.push(sidOf(r.cookie));

  expectErr("7 duplicate email", await call("POST", "/api/auth/register", { body: { name: "Tester", email, password } }), 409, "already exists");

  // ---- who am I ----
  r = await call("GET", "/api/auth/me", { cookie: regCookie });
  check("8 /me with the cookie", r.status === 200 && r.json?.user?.email === email, r.text.slice(0, 150));
  expectErr("9 /me without a cookie", await call("GET", "/api/auth/me"), 401, "Login required");
  expectErr("10 /me with a fake cookie", await call("GET", "/api/auth/me", { cookie: "sid=s%3Afake.fake" }), 401, "Login required");

  // ---- stored safely ----
  const me = await User.findOne({ email });
  const doc = await sessions.findOne({ _id: sidOf(regCookie) });
  check("11 session stored in MongoDB", Boolean(doc) && doc.session.includes(String(me._id)), "no matching document in 'sessions'");

  const withHash = await User.findOne({ email }).select("+passwordHash");
  check("12 password stored as a bcrypt hash",
    withHash.passwordHash.startsWith("$2") && withHash.passwordHash.length === 60 && withHash.passwordHash !== password, withHash.passwordHash);

  // ---- login ----
  const wrong = await call("POST", "/api/auth/login", { body: { email, password: "WrongPassword1" } });
  expectErr("13 wrong password", wrong, 401, "Invalid email or password");
  const unknown = await call("POST", "/api/auth/login", { body: { email: `nobody-${stamp}@test.com`, password } });
  check("14 unknown email gives the SAME message", unknown.status === 401 && unknown.json?.error === wrong.json?.error, unknown.text);
  expectErr("15 operator object instead of an email", await call("POST", "/api/auth/login", { body: { email: { $gt: "" }, password } }), 400, "email");

  r = await call("POST", "/api/auth/login", { body: { email, password }, cookie: regCookie });
  const loginCookie = r.cookie;
  check("16 login ok, session id changes", r.status === 200 && r.json?.user?.email === email && loginCookie && loginCookie !== regCookie, r.text.slice(0, 150));
  if (!loginCookie) throw new Error("Login failed, so the remaining tests cannot run");
  sids.push(sidOf(loginCookie));

  // ---- roles ----
  const game = { title: "Auth Test Game", category: "card", minPlayers: 2, maxPlayers: 4, playTime: 20 };
  expectErr("17 a normal user cannot create a game", await call("POST", "/api/games", { body: game, cookie: loginCookie }), 403, "Admin");
  expectErr("18 no login cannot create a game", await call("POST", "/api/games", { body: game }), 401, "Login required");

  // ---- logout ----
  r = await call("POST", "/api/auth/logout", { cookie: loginCookie });
  check("19 logout", r.status === 204, r.text);
  expectErr("20 the old cookie no longer works", await call("GET", "/api/auth/me", { cookie: loginCookie }), 401, "Login required");
  check("21 session removed from MongoDB", (await sessions.findOne({ _id: sidOf(loginCookie) })) === null, "session still in the database");

  console.log(`\n${pass} passed, ${fail} failed`);
} catch (err) {
  console.error("Test script failed (is the server running?):", err.message);
} finally {
  await User.deleteMany({ email: /^auth-\d+(-b)?@test\.com$/ });
  await mongoose.connection.collection("sessions").deleteMany({ _id: { $in: sids } });
  await mongoose.disconnect();
}