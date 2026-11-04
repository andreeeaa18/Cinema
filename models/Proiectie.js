import mongoose from "mongoose";

const proiectieSchema = new mongoose.Schema(
  {
    film: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Film",
      required: true,
    },
    sala: { type: mongoose.Schema.Types.ObjectId, ref: "Sala", required: true },
    pret: { type: Number, required: true, min: [0, "Pretul nu poate fi negativ"] },
    data: { type: Date, required: true },
    ora: {
      type: String,
      required: true,
      match: [/^([01]\d|2[0-3]):[0-5]\d$/, "Ora trebuie sa fie in format HH:MM"],
    },
  },
  { timestamps: true },
);

export default mongoose.model("Proiectie", proiectieSchema);
