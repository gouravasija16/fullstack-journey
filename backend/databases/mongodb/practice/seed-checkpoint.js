import "dotenv/config";
import { MongoClient } from "mongodb";
const uri = process.env.MONGODB_URI ;
const client = new MongoClient(uri);
const games = [
  { _id: 1, title: "Catan",   category: "strategy", playTime: 90 },
  { _id: 2, title: "Uno",     category: "card",     playTime: 30 },
  { _id: 3, title: "Chess",   category: "strategy", playTime: 60 },
  { _id: 4, title: "Dixit",   category: "party",    playTime: 40 },
  { _id: 5, title: "Risk",    category: "strategy", playTime: 120 },
  { _id: 6, title: "Poker",   category: "card",     playTime: 60 },
  { _id: 7, title: "Skribbl", category: "party",    playTime: 25 }
];

const reservations = [
  { _id: 1, gameId: 1, customer: "Asha",  reservedOn: new Date("2026-10-01") },
  { _id: 2, gameId: 1, customer: "Ravi",  reservedOn: new Date("2026-10-02") },
  { _id: 3, gameId: 2, customer: "Asha",  reservedOn: new Date("2026-10-02") },
  { _id: 4, gameId: 3, customer: "Meera", reservedOn: new Date("2026-10-03") },
  { _id: 5, gameId: 1, customer: "Karan", reservedOn: new Date("2026-10-05") },
  { _id: 6, gameId: 5, customer: "Ravi",  reservedOn: new Date("2026-10-06") },
  { _id: 7, gameId: 6, customer: "Asha",  reservedOn: new Date("2026-10-07") },
  { _id: 8, gameId: 2, customer: "Meera", reservedOn: new Date("2026-10-08") },
  { _id: 9, gameId: 5, customer: "Karan", reservedOn: new Date("2026-10-09") }
];

try {
  await client.connect();
  console.log("Connected successfully to MongoDB!");
  const db = client.db("dicedraw_practice");

  await db.collection("cp_games").deleteMany({});          // safe to re-run
  await db.collection("cp_reservations").deleteMany({});
  await db.collection("cp_games").insertMany(games);
  await db.collection("cp_reservations").insertMany(reservations);

  console.log("games:", await db.collection("cp_games").countDocuments());              // 7
  console.log("reservations:", await db.collection("cp_reservations").countDocuments()); // 9
} catch (err) {
  console.error("Seed failed:", err.message);
  process.exitCode = 1;
} finally {
  if (client) {
    await client.close();
  }
}