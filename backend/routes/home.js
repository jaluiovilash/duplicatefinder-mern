import express from "express";
import { getHomeSummary } from "../controllers/homeController.js";
import { protect } from "../middleware/auth.js";

const router = express.Router();

router.get("/summary", protect, getHomeSummary);

export default router;
