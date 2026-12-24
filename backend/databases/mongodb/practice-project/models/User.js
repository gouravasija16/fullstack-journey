import mongoose from "mongoose";

const userSchema = new mongoose.Schema({
  name:  { type: String, required: true, trim: true, minlength: 2 },
  email: {
    type: String, required: true, unique: true,    // unique index
    lowercase: true, trim: true,                   // "Asha@X.com" becomes "asha@x.com"
    match: [/^\S+@\S+\.\S+$/, "Please enter a valid email"]
  },
  passwordHash: { type: String, required: true,select:false },  // you'll store a bcrypt hash here on Day 31
  role: { type: String, enum: ["user", "admin"], default: "user" }
}, { timestamps: true });

 userSchema.set("toJSON", {
  transform: (doc,ret)=>{delete ret.passwordHash; 
    delete ret._v; 
    return ret;}})
const User = mongoose.model("User", userSchema);
export default User;