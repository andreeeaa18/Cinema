import mongoose from "mongoose";

export const ROLES = ["user", "admin"];

const utilizatorSchema = new mongoose.Schema(
  {
    nume: { type: String, required: true, trim: true },
    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
      match: [/^[^\s@]+@[^\s@]+\.[^\s@]+$/, "Email invalid"],
    },
    parola: { type: String, required: true, select: false },
    rol: {
      type: String,
      enum: { values: ROLES, message: "Rolul trebuie sa fie 'user' sau 'admin'" },
      default: "user",
    },
    puncteBonus: { type: Number, default: 0, min: 0 },
  },
  { timestamps: true },
);

export default mongoose.model("Utilizator", utilizatorSchema);
