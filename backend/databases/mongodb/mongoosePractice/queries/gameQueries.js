import Game from "../models/Game.js";

function badRequest(message) {
  const err = new Error(message);
  err.status = 400;                         // your API will turn this into an HTTP 400 on Day 29-30
  return err;
}

function asString(value, name) {
  if (typeof value !== "string") throw badRequest(`${name} must be text`);   // blocks ?category[$ne]=x
  return value.trim();
}

function positiveInt(value, name) {
  const n = Number(value);
  if (!Number.isInteger(n) || n < 1) throw badRequest(`${name} must be a positive whole number`);
  return n;
}

function escapeRegex(text) {
  return text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");    // turns "." into "\." so it is plain text
}

export function buildGameFilter({ category, search, players, maxTime } = {}) {
  const filter = {};

  if (category) filter.category = asString(category, "category");

  if (search) {
    const text = asString(search, "search");
    if (text) filter.title = { $regex: escapeRegex(text), $options: "i" };   // "i" = case-insensitive
  }

  if (players) {
    const n = positiveInt(players, "players");
    filter.minPlayers = { $lte: n };         // game's minimum is at most n
    filter.maxPlayers = { $gte: n };         // game's maximum is at least n
  }

  if (maxTime) filter.playTime = { $lte: positiveInt(maxTime, "maxTime") };

  return filter;
}

export async function findGames(query = {}) {
  const filter = buildGameFilter(query);

  const page = query.page ? positiveInt(query.page, "page") : 1;
  const limit = Math.min(query.limit ? positiveInt(query.limit, "limit") : 10, 50);   // default 10, never more than 50
  const skip = (page - 1) * limit;

  const [games, total] = await Promise.all([                       // both queries run at the same time
    Game.find(filter).sort({ title: 1, _id: 1 }).skip(skip).limit(limit).lean(),                  //lean() for plain JS object
    Game.countDocuments(filter)
  ]);

  return { games, page, limit, total, totalPages: Math.ceil(total / limit) };
}