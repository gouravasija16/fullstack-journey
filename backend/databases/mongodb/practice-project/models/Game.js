import mongoose from "mongoose";

const gameSchema = new mongoose.Schema({
  title:      { type: String, required: true, trim: true }, //build-in validator
  category:   { type: String, required: true, enum: ["strategy", "card", "party", "family"] }, // build-in validator for what values to be allowed
  minPlayers: { type: Number, required: true, min: 1 }, //build-in validator
  maxPlayers: {
    type: Number, required: true, min: 1, //build-in validator
    validate: {                          //custom validator
      validator: function (value) {               // function(), not an arrow function, so "this" works
        return value >= this.minPlayers;           // "this" = the document being validated
      },
      message: "maxPlayers must be greater than or equal to minPlayers"
    }
  },
  playTime:   { type: Number, required: true, min: 1 }, //build-in validators
  copies:     { type: Number, default: 1, min: 0 }, //build-in validators
  cover:      { type: String, default: "" }, //build-in validators
  tags:       { type: [String], default: [] },
  //build-in validators
  bookingSeq:{type:Number,default:0,select:false} //a counter that exists only to make bookings conflict
}, { timestamps: true });                          // adds createdAt and updatedAt

const Game = mongoose.model("Game", gameSchema);
export default Game;