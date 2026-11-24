import path from "node:path";
import { fileURLToPath } from "node:url";
import dotenv from "dotenv";
import express, { type Request, type Response, type NextFunction } from "express";
import cors from "cors";
import helmet from "helmet";
import rateLimit from "express-rate-limit";
import { prisma } from "./db.js";
import authRoutes from "./routes/auth.js";
import reportRoutes from "./routes/reports.js";
import petRoutes from "./routes/pets.js";
import assignmentRoutes from "./routes/assignments.js";
import operationRoutes from "./routes/operations.js";
import adoptionRoutes from "./routes/adoptions.js";
import dashboardRoutes from "./routes/dashboard.js";
import userRoutes from "./routes/users.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
dotenv.config({ path: path.resolve(__dirname, "../.env") });
dotenv.config(); // fallback to current working directory if present

const app = express();

app.use(helmet());
app.use(
  cors({
    origin: process.env.CLIENT_URL || "http://localhost:5173",
    credentials: true,
  }),
);
app.use(express.json({ limit: "1mb" }));

// Root route - returns API status and endpoint directory
app.get("/", (_req: Request, res: Response) => {
  res.json({
    status: "ok",
    service: "PawRescue API",
    message: "PawRescue backend server is running successfully.",
    version: "1.0.0",
    endpoints: {
      health: "/api/health",
      auth: "/api/auth",
      pets: "/api/pets",
      reports: "/api/reports",
      medical: "/api/medical",
      shelters: "/api/shelters",
      assignments: "/api/assignments",
      adoptions: "/api/adoptions",
      dashboard: "/api/dashboard",
      users: "/api/users",
    },
  });
});

// Health check endpoint
app.get("/api/health", (_req: Request, res: Response) => {
  res.json({ status: "ok", service: "PawRescue API" });
});

// Rate limiter for auth routes (relaxed in development)
const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: process.env.NODE_ENV === "production" ? 60 : 1000,
  message: { message: "Too many login attempts, please try again later." },
});

// Feature routes
app.use("/api/auth", authLimiter, authRoutes);
app.use("/api/reports", reportRoutes);
app.use("/api/pets", petRoutes);
app.use("/api/assignments", assignmentRoutes);
app.use("/api", operationRoutes);
app.use("/api/adoptions", adoptionRoutes);
app.use("/api/dashboard", dashboardRoutes);
app.use("/api/users", userRoutes);

// 404 handler for unmatched routes
app.use((req: Request, res: Response) => {
  res.status(404).json({
    error: "Not Found",
    message: `Cannot ${req.method} ${req.originalUrl}`,
    hint: "Visit / to see available API endpoints",
  });
});

// Error handling middleware
app.use((err: unknown, _req: Request, res: Response, _next: NextFunction) => {
  console.error("UNCAUGHT SERVER ERROR:", err);
  res.status(500).json({ message: "Unexpected server error" });
});

const port = Number(process.env.PORT) || 5000;
const server = app.listen(port, "0.0.0.0", () => {
  console.log(`PawRescue API running on http://127.0.0.1:${port}`);
});

const shutdown = async (signal: string) => {
  console.log(`Received ${signal}. Shutting down gracefully...`);
  server.close(async () => {
    try {
      await prisma.$disconnect();
    } catch (e) {
      console.error("Error disconnecting Prisma on shutdown:", e);
    }
    process.exit(0);
  });
};

process.on("SIGINT", () => shutdown("SIGINT"));
process.on("SIGTERM", () => shutdown("SIGTERM"));
