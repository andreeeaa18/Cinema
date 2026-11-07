import rateLimit from "express-rate-limit";
import { TooManyRequestsException } from "../utils/exceptions.js";

export const authLimiter = rateLimit({
  windowMs: Number(process.env.LOGIN_RATE_WINDOW_MIN || 15) * 60 * 1000,
  limit: Number(process.env.LOGIN_RATE_MAX || 5),
  skipSuccessfulRequests: true,
  standardHeaders: "draft-7",
  legacyHeaders: false,
  handler: (req, res, next) =>
    next(new TooManyRequestsException("Prea multe incercari de autentificare. Incercati din nou mai tarziu")),
});
