import express from "express";
import { getStats, getInsights } from "../controllers/statsController.js";
import { protect } from "../middleware/auth.js";

const router = express.Router();

router.get("/", protect, getStats);
router.get("/insights", protect, getInsights);

export default router;
