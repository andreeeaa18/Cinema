import express from "express";
import { requireAdmin } from "../middleware/auth.js";
import filmController from "../controllers/filmController.js";

const router = express.Router();

router.get("/", filmController.list);
router.get("/:id", filmController.getOne);
router.post("/", requireAdmin, filmController.create);
router.put("/:id", requireAdmin, filmController.update);
router.patch("/:id", requireAdmin, filmController.update);
router.delete("/:id", requireAdmin, filmController.remove);

export default router;
