import express from "express";
import cors from "cors";
import helmet from "helmet";
import rateLimit from "express-rate-limit";
import connectDB from "./config/db.js";
import authRoutes from "./routes/auth.js";
import googleAuthRoutes from "./routes/googleAuth.js";
import uploadRoutes from "./routes/upload.js";
import statsRoutes from "./routes/stats.js";
import homeRoutes from "./routes/home.js";
import filesRoutes from "./routes/files.js";
import outboundRoutes from "./routes/outbound.js";
import dotenv from "dotenv";
import { protect } from "./middleware/auth.js";
dotenv.config();

const app = express();
const PORT = process.env.PORT || 5000;

// Connect to MongoDB
connectDB();

// Security middleware
app.use(
  helmet({
    contentSecurityPolicy: false, // Disable for development
    crossOriginEmbedderPolicy: false,
  })
);

// Rate limiting
const limiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 100, // limit each IP to 100 requests per windowMs
  message: "Too many requests from this IP, please try again later",
});

const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 5, // limit auth attempts
  message: "Too many authentication attempts, please try again later",
});

app.use("/api/", limiter);
app.use("/api/auth/login", authLimiter);
app.use("/api/auth/register", authLimiter);

// CORS configuration
app.use(
  cors({
    origin: process.env.FRONTEND_URL || "http://localhost:5173",
    credentials: true,
  })
);

app.use(express.json({ limit: "10mb" }));
app.use(express.urlencoded({ extended: true, limit: "10mb" }));

// Routes
app.use("/api/auth", authRoutes);
app.use("/api/auth", googleAuthRoutes); // Google OAuth routes
app.use("/upload", protect, uploadRoutes);
app.use("/api/stats", protect, statsRoutes);
app.use("/api/home", protect, homeRoutes);
app.use("/api/files", protect, filesRoutes);
app.use("/api/outbound", protect, outboundRoutes);

// Health check
app.get("/health", (req, res) => {
  res.json({ status: "OK", message: "Server is running" });
});

console.log(
  process.env.clientID,
  process.env.clientSecret,
  process.env.callbackURL
);
app.listen(PORT, () => {
  console.log(`🚀 Server running on http://localhost:${PORT}`);
  console.log(`📊 API Documentation:`);
  console.log(`   - Health: http://localhost:${PORT}/health`);
  console.log(`   - Auth: http://localhost:${PORT}/api/auth/*`);
  console.log(`   - Home: http://localhost:${PORT}/api/home/summary`);
  console.log(`   - Files: http://localhost:${PORT}/api/files`);
  console.log(`   - Stats: http://localhost:${PORT}/api/stats`);
  console.log(`   - Outbound: http://localhost:${PORT}/api/outbound`);
  console.log(
    `\n🔒 Security features enabled: Helmet, Rate limiting, Input validation`
  );
});
