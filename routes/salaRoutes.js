import express from "express";
import { requireAdmin } from "../middleware/auth.js";
import salaController from "../controllers/salaController.js";

const router = express.Router();

router.get("/", salaController.list);
router.get("/:id", salaController.getOne);
router.post("/", requireAdmin, salaController.create);
router.put("/:id", requireAdmin, salaController.update);
router.patch("/:id", requireAdmin, salaController.update);
router.delete("/:id", requireAdmin, salaController.remove);

export default router;
