import mongoose from "mongoose";

const salaSchema = new mongoose.Schema(
  {
    nume: { type: String, required: true, trim: true },
    randuri: {
      type: Number,
      required: true,
      min: [1, "randuri trebuie sa fie cel putin 1"],
      max: [100, "randuri nu poate depasi 100"],
      validate: { validator: Number.isInteger, message: "randuri trebuie sa fie numar intreg" },
    },
    locuriPeRand: {
      type: Number,
      required: true,
      min: [1, "locuriPeRand trebuie sa fie cel putin 1"],
      max: [15, "locuriPeRand nu poate depasi 15"],
      validate: { validator: Number.isInteger, message: "locuriPeRand trebuie sa fie numar intreg" },
    },
  },
  { timestamps: true },
);

salaSchema.virtual("capacitate").get(function () {
  return this.randuri * this.locuriPeRand;
});

export default mongoose.model("Sala", salaSchema);
