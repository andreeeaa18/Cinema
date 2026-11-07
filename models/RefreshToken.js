import mongoose from "mongoose";

const refreshTokenSchema = new mongoose.Schema({
  tokenHash: { type: String, required: true, unique: true },
  utilizator: { type: mongoose.Schema.Types.ObjectId, ref: "Utilizator", required: true, index: true },
 
  accessJti: { type: String, index: true },
  expiresAt: { type: Date, required: true, index: { expires: 0 } },
});

export default mongoose.model("RefreshToken", refreshTokenSchema);
