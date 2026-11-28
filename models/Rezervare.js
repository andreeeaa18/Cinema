import mongoose from "mongoose";

const rezervareSchema = new mongoose.Schema(
  {
    proiectie: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Proiectie",
      required: true,
    },
    utilizator: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Utilizator",
      required: true,
    },
    locuri: {
      type: [String],
      required: true,
      validate: {
        validator: (v) => v.length > 0,
        message: "Trebuie specificat cel putin un loc",
      },
    },
    pretTotal: { type: Number, default: 0, min: 0 },
    bileteGratuiteFolosite: { type: Number, default: 0, min: 0 },
    checkIn: { type: Boolean, default: false },
    dataCheckIn: { type: Date },
    puncteAcordate: { type: Number, default: 0, min: 0 },
  },
  { timestamps: true },
);

rezervareSchema.index({ proiectie: 1, locuri: 1 }, { unique: true });

export default mongoose.model("Rezervare", rezervareSchema);
