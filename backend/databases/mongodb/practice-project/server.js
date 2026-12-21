import "dotenv/config";                // first, so process.env is ready for the files below
import app from "./app.js";
import { connectDB } from "./db.js";

process.on("unhandledRejection", (err) => console.error("Unhandled rejection:", err));   // last-resort log

const port = process.env.PORT || 3000;
await connectDB();
app.listen(port, () => console.log(`Server running on port ${port}`));