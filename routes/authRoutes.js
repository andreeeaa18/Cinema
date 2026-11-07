import express from "express";
import { authenticate } from "../middleware/auth.js";
import { authLimiter } from "../middleware/rateLimiter.js";
import authService from "../services/authService.js";

const router = express.Router();

const login = async (req, res, next) => {
  try {
    res.json(await authService.login(req.body ?? {}));
  } catch (err) {
    next(err);
  }
};

const refresh = async (req, res, next) => {
  try {
    res.json(await authService.refresh(req.body ?? {}));
  } catch (err) {
    next(err);
  }
};

const logout = async (req, res, next) => {
  try {
    await authService.logout(req.auth, req.body ?? {});
    res.status(204).end();
  } catch (err) {
    next(err);
  }
};

router.post("/login", authLimiter, login);
router.post("/refresh", authLimiter, refresh);
router.post("/logout", authenticate, logout);

export default router;
