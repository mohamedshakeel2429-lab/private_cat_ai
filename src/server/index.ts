import express from "express";
import { createServer } from "http";
import { Server } from "socket.io";
import cors from "cors";
import path from "path";
import { fileURLToPath } from "url";
import { createServer as createViteServer } from "vite";
import { connectDB } from "./config/database.ts";
import { setupSocket } from "./socket/index.ts";
import { generateToken } from "./middleware/auth.ts";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

export async function startServer() {
  const app = express();
  const httpServer = createServer(app);
  const PORT = Number(process.env.PORT) || 3000;

  // Connect to MongoDB
  const connected = await connectDB();
  if (!connected) {
    console.warn(">>> WARNING: Server starting without MongoDB connection.");
    console.warn(">>> Some features will be unavailable until DB is connected.");
  }

  app.use(cors());
  app.use(express.json());

  // Socket.IO setup
  const io = new Server(httpServer, {
    cors: {
      origin: "*",
      methods: ["GET", "POST"],
    },
  });

  setupSocket(io);

  // API Routes
  app.get("/api/health", (req, res) => {
    res.json({ status: "ok", timestamp: new Date().toISOString() });
  });

  app.post("/api/auth/anonymous", (req, res) => {
    const { username, color } = req.body;
    if (!username || !color) {
      return res.status(400).json({ error: "Username and color are required" });
    }
    
    const token = generateToken({ username, color });
    res.json({ token });
  });

  // Vite integration
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  httpServer.listen(PORT, "0.0.0.0", () => {
    console.log(`>>> CyberChat Server running on http://0.0.0.0:${PORT}`);
  });

  // Handle errors
  httpServer.on("error", (error: any) => {
    if (error.code === "EADDRINUSE") {
      console.error(`Port ${PORT} is already in use.`);
      process.exit(1);
    } else {
      console.error("Server error:", error);
    }
  });
}
