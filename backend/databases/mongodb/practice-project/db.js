import "dotenv/config"
import mongoose from "mongoose"

export async function connectDB(){
    await mongoose.connect(process.env.MONGODB_URI,{dbName:process.env.DB_NAME || "dicedraw"})
    console.log("Mongoose connected")
}