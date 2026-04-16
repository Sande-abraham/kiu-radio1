import express from "express";
import { createServer as createViteServer } from "vite";
import path from "path";
import { fileURLToPath } from "url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

async function startServer() {
  const app = express();
  const PORT = 3000;

  // Middleware
  app.use(express.json());

  // API Router
  const apiRouter = express.Router();

  apiRouter.get("/health", (req, res) => {
    res.json({ status: "ok", message: "KIU Campus Portal API is running" });
  });

  // Mock Student Records API
  apiRouter.get("/student/records", (req, res) => {
    res.json({
      gpa: 3.8,
      credits: 120,
      semester: "Spring 2026",
      courses: [
        { id: "CS101", name: "Introduction to Computer Science", grade: "A" },
        { id: "MA201", name: "Calculus II", grade: "B+" },
        { id: "ENG102", name: "Academic Writing", grade: "A-" },
      ]
    });
  });

  // Radio Status API
  apiRouter.get("/radio/status", (req, res) => {
    console.log(`[${new Date().toISOString()}] GET /api/radio/status`);
    res.json({
      isLive: true,
      listeners: 1234,
      currentShow: "Morning Campus Vibes",
      dj: "DJ Sparkle",
      nextShow: "Academic Hour",
      startTime: new Date().toISOString(),
    });
  });

  app.use("/api", apiRouter);

  // Catch-all for /api routes that don't exist - return JSON instead of HTML
  app.use("/api", (req, res) => {
    res.status(404).json({ error: "API route not found" });
  });

  // Global Error Handler
  app.use((err: any, req: express.Request, res: express.Response, next: express.NextFunction) => {
    console.error('Unhandled Server Error:', err);
    if (req.path.startsWith('/api')) {
      res.status(500).json({ error: "Internal Server Error", message: err.message });
    } else {
      next(err);
    }
  });

  // Vite middleware for development
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error("Failed to start server:", err);
  process.exit(1);
});
