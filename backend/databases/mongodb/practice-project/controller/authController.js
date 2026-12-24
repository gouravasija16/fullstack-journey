import bcrypt from "bcryptjs";
import User from "../models/User.js";
import { asyncHandler } from "../middleware/asyncHandler.js";
import { ApiError } from "../utils/ApiError.js";

const ROUNDS = 12;
const DUMMY_HASH = await bcrypt.hash("not-a-real-password", ROUNDS);   // see "same time" below

const regenerate = (req) => new Promise((resolve, reject) => req.session.regenerate((e) => (e ? reject(e) : resolve())));
const destroy = (req) => new Promise((resolve, reject) => req.session.destroy((e) => (e ? reject(e) : resolve())));
const publicUser = (u) => ({ id: u._id, name: u.name, email: u.email, role: u.role });

function text(value, name) {                       // text only: blocks {"$ne": null} style injection
  if (typeof value !== "string") throw new ApiError(400, `${name} must be text`);
  return value;
}
function checkPassword(password) {
  if (password.length < 8 || Buffer.byteLength(password, "utf8") > 72) {
    throw new ApiError(400, "Password must be 8 to 72 characters long");
  }
}
const bodyOf = (req) => (req.body && typeof req.body === "object" && !Array.isArray(req.body) ? req.body : {});

// POST /api/auth/register
export const register = asyncHandler(async (req, res) => {
  const body = bodyOf(req);
  const name = text(body.name, "name");
  const email = text(body.email, "email");
  const password = text(body.password, "password");
  checkPassword(password);

  // role is never read from the body, so nobody can register as admin
  const user = await User.create({ name, email, passwordHash: await bcrypt.hash(password, ROUNDS) });

  await regenerate(req);                           // a fresh session id
  req.session.userId = user._id.toString();
  res.status(201).json({ user: publicUser(user) });
});

// POST /api/auth/login
export const login = asyncHandler(async (req, res) => {
  const body = bodyOf(req);
  const email = text(body.email, "email").trim().toLowerCase();
  const password = text(body.password, "password");

  const user = await User.findOne({ email }).select("+passwordHash");
  const ok = await bcrypt.compare(password, user ? user.passwordHash : DUMMY_HASH);
  if (!user || !ok) throw new ApiError(401, "Invalid email or password");   // one message for both cases

  await regenerate(req);
  req.session.userId = user._id.toString();
  res.status(200).json({ user: publicUser(user) });
});

// POST /api/auth/logout
export const logout = asyncHandler(async (req, res) => {
  await destroy(req);                              // deletes the session from MongoDB
  res.clearCookie("sid");
  res.status(204).end();
});

// GET /api/auth/me  (after requireLogin)
export const me = (req, res) => res.status(200).json({ user: publicUser(req.user) });