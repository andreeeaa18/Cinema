import express from "express";
import { requireAdmin } from "../middleware/auth.js";
import utilizatorController from "../controllers/utilizatorController.js";

const router = express.Router();

router.get("/", utilizatorController.list);
router.get("/:id", utilizatorController.getOne);
router.post("/", requireAdmin, utilizatorController.create);
router.put("/:id", requireAdmin, utilizatorController.update);
router.patch("/:id", requireAdmin, utilizatorController.update);
router.delete("/:id", requireAdmin, utilizatorController.remove);

export default router;
