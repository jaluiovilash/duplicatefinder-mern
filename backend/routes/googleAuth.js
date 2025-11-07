import express from "express";
import { googleLogin } from "../controllers/googleAuthController.js";
const router = express.Router();

// Redirect user to Google login
router.post("/google", googleLogin);

export default router;
