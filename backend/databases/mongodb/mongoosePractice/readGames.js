import mongoose from "mongoose";
import { connectDB } from "./db.js";
import Game from "./models/Game.js";

try {
  await connectDB();

  console.log("Total:", await Game.countDocuments());                      

  const strategy = await Game.find({ category: "strategy" }).select("title playTime -_id");
  console.log("Strategy:", strategy);

  const longest = await Game.find().sort({ playTime: -1 }).limit(3).select("title playTime -_id");
  console.log("Longest 3:", longest);

  const one = await Game.findOne({ title: "Catan" }).lean();               // lean() = plain object, faster
  console.log("Catan:", one);
} catch (err) {
  console.error(err.message);
} finally {
  await mongoose.disconnect();
}