import express from "express";
import cors from "cors";
import http from "http";
import { Server } from "socket.io";
import fs from "fs";
// import "./db.js";

import createApiRoutes from "./routes/api.js";
import userRoutes from "./routes/users.js";
import settingsRoutes from "./routes/settings.js";
import reportsRoutes from "./routes/reports.js";
import authRoutes from "./routes/auth.js";
import auditLogsRoutes from "./routes/auditLogs.js";
import dashboardRoutes from "./routes/dashboard.js";
import notificationsRoutes from "./routes/notifications.js";
import suppliersRoutes from "./routes/suppliers.js";
import inventoryRoutes from "./routes/inventory.js";
import stockInRoutes from "./routes/stockinRoutes.js";
import lowStockRoutes from "./routes/lowstock.js";

console.log("🚀 THIS SERVER FILE IS RUNNING");
console.log("INDEX FILE RUNNING");

// ✅ FIRST create app
const app = express();

// ✅ middleware
app.use(cors());
app.use(express.json());

// 🔐 Request User Context Middleware
app.use((req, res, next) => {
  if (!req.user) {
    req.user = {
      id: null,
      name: "System User",
      role: "STAFF"
    };
  }
  next();
});

// 🔥 CREATE HTTP SERVER (before routes that need io)
const server = http.createServer(app);

// 🔥 CREATE SOCKET.IO SERVER
export const io = new Server(server, {
  cors: {
    origin: "*",
    methods: ["GET", "POST"]
  }
});

// ================= ROUTES =================

// 🧪 TEMPORARY TEST ROUTE
app.post("/test-login", (req, res) => {
  console.log("✅ TEST LOGIN HIT");
  console.log("Test login body:", req.body);
  res.send("ok");
});

// ✅ CONFIG API ENDPOINTS
// GET config
app.get("/api/config", (req, res) => {
  try {
    const data = fs.readFileSync("config.json", "utf8");
    res.json(JSON.parse(data));
  } catch (error) {
    console.error("Error reading config:", error);
    // Return default config if file doesn't exist
    res.json({ 
      appName: "Inventory System",
      version: "1.0.0",
      settings: {}
    });
  }
});

// POST/Save config
app.post("/api/config", (req, res) => {
  try {
    fs.writeFileSync("config.json", JSON.stringify(req.body, null, 2));
    res.json({ success: true, message: "Config saved successfully" });
  } catch (error) {
    console.error("Error saving config:", error);
    res.status(500).json({ success: false, error: "Failed to save config" });
  }
});

// auth routes
app.use("/api/auth", authRoutes);

// feature routes
app.use("/api/reports", reportsRoutes);
app.use("/api/settings", settingsRoutes);
app.use("/api/users", userRoutes);
app.use("/api/audit-logs", auditLogsRoutes);
app.use("/api/dashboard", dashboardRoutes);
app.use("/api/notifications", notificationsRoutes);
app.use("/api/suppliers", suppliersRoutes);
app.use("/api/inventory", inventoryRoutes);
app.use("/api/stock-in", stockInRoutes);
app.use("/api/lowstock", lowStockRoutes);

// main API routes (now io is defined)
app.use("/api", createApiRoutes(io));

// health check
app.get("/health", (req, res) => {
  res.send("Server running");
});

// 🔥 SOCKET CONNECTION HANDLER
io.on("connection", (socket) => {
  console.log("⚡ Client connected:", socket.id);

  socket.on("disconnect", () => {
    console.log("❌ Client disconnected:", socket.id);
  });

  // Optional: Handle custom events
  socket.on("join-room", (room) => {
    socket.join(room);
    console.log(`📌 Socket ${socket.id} joined room: ${room}`);
  });

  socket.on("leave-room", (room) => {
    socket.leave(room);
    console.log(`📌 Socket ${socket.id} left room: ${room}`);
  });
});

console.log("");

// ✅ START SERVER (using server.listen instead of app.listen)
server.listen(5050, () => {
  console.log("🚀 Server running on port 5050");
});