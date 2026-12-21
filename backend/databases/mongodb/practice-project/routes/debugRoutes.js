import { Router } from "express";
import Game from "../models/Game.js";
import User from "../models/User.js";
import { asyncHandler } from "../middleware/asyncHandler.js";

const router = Router();

router.get("/crash", () => {
  throw new Error("SECRET internal detail: the password is hunter2");   // a sync bug
});

router.get("/async-crash", asyncHandler(async () => {
  await Promise.reject(new Error("SECRET async failure"));              // an async bug
}));

router.get("/validation", asyncHandler(async () => {
  await Game.create({ title: "Incomplete" });                           // missing required fields
}));

router.get("/duplicate", asyncHandler(async () => {
  await User.deleteMany({ email: "dup@debug.test" });
  await User.create({ name: "Dup", email: "dup@debug.test", passwordHash: "x" });
  await User.create({ name: "Dup", email: "dup@debug.test", passwordHash: "x" });   // unique index fails
}));

export default router;