import mongoose from "mongoose";
import { connectDB } from "./db.js";
import { findGames } from "./queries/gameQueries.js";

let pass = 0, fail = 0;

function check(label, actual, expected) {
  const ok = JSON.stringify(actual) === JSON.stringify(expected);
  ok ? pass++ : fail++;
  console.log(ok ? "PASS" : "FAIL", label);
  if (!ok) console.log("   got:     ", JSON.stringify(actual), "\n   expected:", JSON.stringify(expected));
}

const titles = (r) => r.games.map(g => g.title);

async function expectBadRequest(label, query) {
  try { await findGames(query); check(label, "no error", "status 400"); }
  catch (err) { check(label, err.status, 400); }
}

try {
  await connectDB();

  // --- filters (limit 50 so everything fits on one page) ---
  let r = await findGames({ limit: 50 });
  check("1 no filters: total", r.total, 15);

  r = await findGames({ category: "strategy", limit: 50 });
  check("2 category=strategy", titles(r), ["Catan", "Chess", "Pandemic", "Risk", "Splendor"]);

  r = await findGames({ search: "ca", limit: 50 });
  check("3 search=ca", titles(r), ["Carcassonne", "Catan"]);

  r = await findGames({ search: "CA", limit: 50 });
  check("4 search=CA (case-insensitive)", titles(r), ["Carcassonne", "Catan"]);

  r = await findGames({ players: "4", limit: 50 });
  check("5 players=4: total", r.total, 14);
  check("5b players=4 excludes Chess (2-2)", titles(r).includes("Chess"), false);

  r = await findGames({ players: "1", limit: 50 });
  check("6 players=1", titles(r), ["Jenga"]);

  r = await findGames({ players: "10", limit: 50 });
  check("7 players=10", titles(r), ["Skribbl", "Uno"]);

  r = await findGames({ maxTime: "30", limit: 50 });
  check("8 maxTime=30", titles(r), ["Codenames", "Jenga", "Skribbl", "Splendor", "Uno"]);

  r = await findGames({ category: "strategy", players: "4", maxTime: "60", limit: 50 });
  check("9 strategy + 4 players + 60 min", titles(r), ["Pandemic", "Splendor"]);

  // --- pagination (5 per page, sorted by title) ---
  r = await findGames({ page: "1", limit: "5" });
  check("10a page 1", titles(r), ["Azul", "Carcassonne", "Catan", "Chess", "Codenames"]);
  r = await findGames({ page: "2", limit: "5" });
  check("10b page 2", titles(r), ["Dixit", "Jenga", "Monopoly", "Pandemic", "Poker"]);
  r = await findGames({ page: "3", limit: "5" });
  check("10c page 3", titles(r), ["Risk", "Skribbl", "Splendor", "Ticket to Ride", "Uno"]);
  check("10d totalPages", r.totalPages, 3);

  r = await findGames({ page: "4", limit: "5" });
  check("11 page 4 is empty, total still 15", [r.games.length, r.total], [0, 15]);

  r = await findGames({ limit: "1000" });
  check("12 limit is capped", r.limit, 50);

  // --- search text is escaped (it is plain text, not a pattern) ---
  r = await findGames({ search: ".*", limit: 50 });
  check("13 search='.*' matches nothing", r.total, 0);
  r = await findGames({ search: "(", limit: 50 });
  check("14 search='(' does not crash", r.total, 0);

  // --- bad input ---
  await expectBadRequest("15 players=abc", { players: "abc" });
  await expectBadRequest("16 maxTime=-5", { maxTime: "-5" });
  await expectBadRequest("17 page=0", { page: "0" });
  await expectBadRequest("18 category as an object (injection)", { category: { $ne: "strategy" } });

  console.log(`\n${pass} passed, ${fail} failed`);
} catch (err) {
  console.error("Test script failed:", err.message);
} finally {
  await mongoose.disconnect();
}