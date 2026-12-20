import mongoose from "mongoose";

const reservationSchema = new mongoose.Schema({
  user: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },   // ref = the MODEL name
  game: { type: mongoose.Schema.Types.ObjectId, ref: "Game", required: true },
  startDate: { type: Date, required: true },
  endDate: {
    type: Date, required: true,
    validate: {
      validator: function (value) { return value > this.startDate; },
      message: "endDate must be after startDate"
    }
  }
}, { timestamps: true });

reservationSchema.index({ user: 1, startDate: 1 });   // fast "my bookings"
reservationSchema.index({ game: 1, startDate: 1 });   // fast "bookings for a game" (Day 32 availability)

export default mongoose.model("Reservation", reservationSchema);