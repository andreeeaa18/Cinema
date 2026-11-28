import mongoose from "mongoose";

export const TIPURI_ABONAMENT = {
  Standard: { bileteGratuitePeLuna: 2, reducere: 10, punctePerBilet: 10 },
  VIP: { bileteGratuitePeLuna: 5, reducere: 20, punctePerBilet: 20 },
  Unlimited: { bileteGratuitePeLuna: 30, reducere: 30, punctePerBilet: 30 },
};

export const PUNCTE_FARA_ABONAMENT = 5;

const abonamentSchema = new mongoose.Schema(
  {
    utilizator: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Utilizator",
      required: [true, "utilizator este obligatoriu"],
      unique: true,
    },
    tip: {
      type: String,
      required: [true, "tip este obligatoriu"],
      enum: { values: Object.keys(TIPURI_ABONAMENT), message: "Tipul trebuie sa fie Standard, VIP sau Unlimited" },
    },
    bileteGratuiteRamase: { type: Number, min: [0, "bileteGratuiteRamase nu poate fi negativ"] },
    dataReinnoire: { type: Date },
    activ: { type: Boolean, default: true },
  },
  { timestamps: true },
);

export default mongoose.model("Abonament", abonamentSchema);
