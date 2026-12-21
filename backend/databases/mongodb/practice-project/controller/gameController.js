import mongoose from "mongoose";
import Game from "../models/Game.js";
import { findGames } from "../queries/gameQueries.js";
import { asyncHandler } from "../middleware/asyncHandler.js";
import { ApiError } from "../utils/ApiError.js";

export const listGames = asyncHandler(async (req, res) => {
  const result = await findGames(req.query);       // filters, search, pagination (Day 27)
  res.status(200).json(result);
});

export const getGame = asyncHandler(async (req, res) => {
  const { id } = req.params;
  if (!mongoose.isValidObjectId(id)) throw new ApiError(400, "Invalid game id");
  const game = await Game.findById(id).lean();
  if (!game) throw new ApiError(404, "Game not found");
  res.status(200).json(game);
});