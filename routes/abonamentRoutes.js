import express from "express";
import { authenticate, requireAdmin } from "../middleware/auth.js";
import abonamentController from "../controllers/abonamentController.js";

const router = express.Router();

router.get("/", requireAdmin, abonamentController.list);
router.get("/utilizator/:userId", authenticate, abonamentController.getByUtilizator);
router.post("/reinnoire", requireAdmin, abonamentController.reinnoire);
router.get("/:id", requireAdmin, abonamentController.getOne);
router.post("/", requireAdmin, abonamentController.create);
router.put("/:id", requireAdmin, abonamentController.update);
router.patch("/:id", requireAdmin, abonamentController.update);
router.delete("/:id", requireAdmin, abonamentController.remove);

export default router;
