import express from "express";
import { requireAdmin } from "../middleware/auth.js";
import proiectieController from "../controllers/proiectieController.js";

const router = express.Router();

router.get("/", proiectieController.list);
router.get("/:id", proiectieController.getOne);
router.post("/", requireAdmin, proiectieController.create);
router.put("/:id", requireAdmin, proiectieController.update);
router.patch("/:id", requireAdmin, proiectieController.update);
router.delete("/:id", requireAdmin, proiectieController.remove);

export default router;
