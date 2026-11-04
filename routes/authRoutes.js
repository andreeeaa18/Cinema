import express from "express";
import authService from "../services/authService.js";

const router = express.Router();

const login = async (req, res, next) => {
  try {
    res.json(await authService.login(req.body ?? {}));
  } catch (err) {
    next(err);
  }
};

router.post("/login", login);

export default router;
