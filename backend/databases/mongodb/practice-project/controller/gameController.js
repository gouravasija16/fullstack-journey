import mongoose from "mongoose";
import Game from "../models/Game.js";
import { findGames } from "../queries/gameQueries.js";
import { asyncHandler } from "../middleware/asyncHandler.js";
import { ApiError } from "../utils/ApiError.js";
import Reservation from "../models/Reservation.js"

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

const ALLOWED = ["title", "category", "minPlayers", "maxPlayers", "playTime", "copies", "cover", "tags"];

// Copy only the fields we allow. Anything else (like "role" or "_id") is ignored.
function pickGameFields(body) {
  if (!body || typeof body !== "object" || Array.isArray(body)) {
    throw new ApiError(400, "Request body must be a JSON object");
  }
  const data = {};
  for (const key of ALLOWED) {
    if (body[key] !== undefined) data[key] = body[key];
  }
  return data;
}

// POST /api/games
export const createGame = asyncHandler(async (req, res) => {
  const game = await Game.create(pickGameFields(req.body));      // schema validation runs here
  res.status(201).json(game);
});

// PUT /api/games/:id
export const updateGame = asyncHandler(async (req, res) => {
  const { id } = req.params;
  if (!mongoose.isValidObjectId(id)) throw new ApiError(400, "Invalid game id");

  const changes = pickGameFields(req.body);
  if (Object.keys(changes).length === 0) throw new ApiError(400, "No valid fields to update");

  const game = await Game.findById(id);
  if (!game) throw new ApiError(404, "Game not found");

  game.set(changes);                                             // changes only in memory so far
  if (game.minPlayers > game.maxPlayers) {                       // explicit check, because min and max depend on each other
    throw new ApiError(400, "minPlayers cannot be greater than maxPlayers");
  }
  await game.save();                                             // runs the other validators, then saves
  res.status(200).json(game);
});

// DELETE /api/games/:id
export const deleteGame = asyncHandler(async (req, res) => {
  const { id } = req.params;
  if (!mongoose.isValidObjectId(id)) throw new ApiError(400, "Invalid game id");

  if (await Reservation.exists({ game: id })) {                  // no foreign keys in MongoDB, so we check by hand
    throw new ApiError(409, "Game has reservations and cannot be deleted");
  }
  const game = await Game.findByIdAndDelete(id);
  if (!game) throw new ApiError(404, "Game not found");

  res.status(204).end();                                         // 204 = success, nothing to send back
});