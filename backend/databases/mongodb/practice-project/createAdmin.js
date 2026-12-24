import mongoose from "mongoose";
import bcrypt from "bcryptjs";
import { connectDB } from "./db.js";
import User from "./models/User.js";

const [rawEmail, password, name = "Admin"] = process.argv.slice(2);
if (!rawEmail || !password || password.length < 8) {
  console.error("Usage: node createAdmin.js <email> <password (8+ chars)> [name]");
  process.exit(1);
}
const email = rawEmail.trim().toLowerCase();

try {
  await connectDB();
  const passwordHash = await bcrypt.hash(password, 12);
  let user = await User.findOne({ email });
  if (user) { user.name = name; user.role = "admin"; user.passwordHash = passwordHash; await user.save(); }
  else user = await User.create({ name, email, passwordHash, role: "admin" });
  console.log("Admin ready:", user.email);
} catch (err) {
  console.error("Failed:", err.message);
  process.exitCode = 1;
} finally {
  await mongoose.disconnect();
}