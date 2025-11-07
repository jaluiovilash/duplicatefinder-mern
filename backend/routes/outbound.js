import express from "express";
import { sendToPartner } from "../controllers/outboundController.js";
import { protect } from "../middleware/auth.js";

const router = express.Router();

router.post("/:fileId/send", protect, sendToPartner);

export default router;
