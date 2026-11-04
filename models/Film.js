import mongoose from "mongoose";

const filmSchema = new mongoose.Schema(
  {
    titlu: { type: String, required: true, trim: true },
    gen: { type: String, default: "Drama", trim: true, minlength: [2, "Genul este prea scurt"] },
    durataMin: {
      type: Number,
      min: [1, "Durata trebuie sa fie de cel putin 1 minut"],
      max: [240, "Durata nu poate depasi 240 de minute"],
      validate: { validator: Number.isInteger, message: "Durata trebuie sa fie numar intreg" },
    },
    anulLansarii: {
      type: Number,
      min: [1888, "Anul lansarii este invalid"],
      max: [new Date().getFullYear() + 5, "Anul lansarii este invalid"],
      validate: { validator: Number.isInteger, message: "Anul lansarii trebuie sa fie numar intreg" },
    },
  },
  { timestamps: true },
);

export default mongoose.model("Film", filmSchema);
