import mongoose from "mongoose";
import Game from "../models/Game.js";
import Reservation from "../models/Reservation.js";
import { asyncHandler } from "../middleware/asyncHandler.js";
import { ApiError } from "../utils/ApiError.js";

const MAX_DAYS = 14;
const DAY_MS = 24 * 60 * 60 * 1000;

const ymd = (date) => date.toISOString().slice(0, 10);          // Date -> "2027-01-10"

function parseDay(value, name) {
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    throw new ApiError(400, `${name} must be a date like 2027-01-31`);
  }
  const date = new Date(`${value}T00:00:00.000Z`);
  if (Number.isNaN(date.getTime()) || ymd(date) !== value) {     // catches 2027-02-31
    throw new ApiError(400, `${name} is not a real date`);
  }
  return date;
}

function todayUtc() {
  const d = new Date();
  d.setUTCHours(0, 0, 0, 0);
  return d;
}

// POST /api/reservations
export const createReservation = asyncHandler(async (req, res) => {
  const body = req.body && typeof req.body === "object" && !Array.isArray(req.body) ? req.body : {};

  const { gameId } = body;
  if (typeof gameId !== "string" || !mongoose.isValidObjectId(gameId)) throw new ApiError(400, "Invalid game id");

  const start = parseDay(body.startDate, "startDate");
  const end = parseDay(body.endDate, "endDate");
  if (start < todayUtc()) throw new ApiError(400, "startDate cannot be in the past");
  if (end <= start) throw new ApiError(400, "endDate must be after startDate");
  if ((end - start) / DAY_MS > MAX_DAYS) throw new ApiError(400, `A reservation can last at most ${MAX_DAYS} days`);

  const game = await Game.findById(gameId).lean();
  if (!game) throw new ApiError(404, "Game not found");

  // Reservations of this game that overlap the requested dates
  const overlap = { game: game._id, startDate: { $lt: end }, endDate: { $gt: start } };

  if (await Reservation.exists({ ...overlap, user: req.user._id })) {
    throw new ApiError(409, "You already have this game for those dates");
  }
  const taken = await Reservation.countDocuments(overlap);
  if (taken >= (game.copies ?? 1)) throw new ApiError(409, "No copy available for those dates");

  // The user always comes from the login, never from the request body
  const reservation = await Reservation.create({ user: req.user._id, game: game._id, startDate: start, endDate: end });

  res.status(201).json({
    id: reservation._id,
    game: { id: game._id, title: game.title, cover: game.cover },
    startDate: ymd(start),
    endDate: ymd(end)
  });
});

// GET /api/reservations/mine
export const myReservations = asyncHandler(async (req, res) => {
  const rows = await Reservation.find({ user: req.user._id })
    .sort({ startDate: 1, _id: 1 })
    .populate("game", "title cover")
    .lean();

  res.status(200).json({
    reservations: rows.map((r) => ({
      id: r._id,
      game: r.game ? { id: r.game._id, title: r.game.title, cover: r.game.cover } : null,
      startDate: ymd(r.startDate),
      endDate: ymd(r.endDate)
    }))
  });
});

// DELETE /api/reservations/:id
export const cancelReservation = asyncHandler(async (req, res) => {
  const { id } = req.params;
  if (!mongoose.isValidObjectId(id)) throw new ApiError(400, "Invalid reservation id");

  const reservation = await Reservation.findById(id);
  if (!reservation) throw new ApiError(404, "Reservation not found");

  const isOwner = reservation.user.toString() === req.user._id.toString();
  if (!isOwner && req.user.role !== "admin") {
    throw new ApiError(403, "You can only cancel your own reservations");
  }

  await reservation.deleteOne();
  res.status(204).end();
});