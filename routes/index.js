import express from "express";
import authRoutes from "./authRoutes.js";
import filmRoutes from "./filmRoutes.js";
import salaRoutes from "./salaRoutes.js";
import utilizatorRoutes from "./utilizatorRoutes.js";
import proiectieRoutes from "./proiectieRoutes.js";
import rezervareRoutes from "./rezervareRoutes.js";
import abonamentRoutes from "./abonamentRoutes.js";

const router = express.Router();

router.use("/auth", authRoutes);
router.use("/filme", filmRoutes);
router.use("/sali", salaRoutes);
router.use("/utilizatori", utilizatorRoutes);
router.use("/proiectii", proiectieRoutes);
router.use("/rezervari", rezervareRoutes);
router.use("/abonamente", abonamentRoutes);

export default router;
