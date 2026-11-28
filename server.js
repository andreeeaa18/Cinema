import "./config/env.js"; 
import connectDB from "./config/db.js";
import app from "./app.js";
import authService from "./services/authService.js";
import { startReinnoireAbonamente } from "./jobs/reinnoireAbonamente.js";

if (!process.env.JWT_SECRET) {
  console.error("JWT_SECRET is not set");
  process.exit(1);
}

const PORT = process.env.PORT || 3000;

async function start() {
  await connectDB();
  await authService.seedAdmin();
  startReinnoireAbonamente();
  app.listen(PORT, () => console.log(`Server listening on http://localhost:${PORT}`));
}

start().catch((err) => {
  console.error("Failed to start:", err);
  process.exit(1);
});
