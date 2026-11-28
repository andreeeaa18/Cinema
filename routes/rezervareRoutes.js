import express from "express";
import { authenticate, requireAdmin } from "../middleware/auth.js";
import rezervareController from "../controllers/rezervareController.js";

const router = express.Router();

router.post("/calculeaza-pret", authenticate, rezervareController.calculeazaPret);
router.post("/:id/check-in", requireAdmin, rezervareController.checkIn);
router.get("/", authenticate, rezervareController.list);
router.get("/:id", authenticate, rezervareController.getOne);
router.post("/", authenticate, rezervareController.create);
router.put("/:id", requireAdmin, rezervareController.update);
router.patch("/:id", requireAdmin, rezervareController.update);
router.delete("/:id", authenticate, rezervareController.remove);

export default router;
