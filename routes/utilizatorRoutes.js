import express from "express";
import { authenticate, requireAdmin } from "../middleware/auth.js";
import utilizatorController from "../controllers/utilizatorController.js";

const router = express.Router();

router.get("/", requireAdmin, utilizatorController.list);
router.get("/:id", authenticate, utilizatorController.getOne);
router.post("/", requireAdmin, utilizatorController.create);
router.put("/:id", requireAdmin, utilizatorController.update);
router.patch("/:id", requireAdmin, utilizatorController.update);
router.delete("/:id", requireAdmin, utilizatorController.remove);

export default router;
