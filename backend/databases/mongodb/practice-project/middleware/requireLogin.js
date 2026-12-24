import User from "../models/User.js";
import { ApiError } from "../utils/ApiError.js";
import { asyncHandler } from "./asyncHandler.js";

export const requireLogin = asyncHandler(async (req, res, next) => {
  const id = req.session?.userId;
  if (!id) throw new ApiError(401, "Login required");

  const user = await User.findById(id);            // load the user fresh: handles deleted users and role changes
  if (!user) {
    await new Promise((resolve) => req.session.destroy(resolve));
    throw new ApiError(401, "Login required");
  }
  req.user = user;
  next();
});

export function requireAdmin(req, res, next) {      // must come AFTER requireLogin
  if (req.user?.role !== "admin") return next(new ApiError(403, "Admin access required"));
  next();
}