// ============================================================================
// server.js — THE MAIN BRAIN OF OUR BACKEND
// ============================================================================
// What does this file do?
// 1. Starts a web server on http://localhost:5000
// 2. Allows our React frontend (on port 5173) to talk to this server safely
// 3. Makes sure our saved folders (scripts, audio, photos, videos) exist
// 4. Exposes API endpoints (URLs) that React will call in each step
// ============================================================================

import express from "express";
import cors from "cors";
import dotenv from "dotenv";
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";
import scriptRoutes from "./routes/scriptRoutes.js";
import voiceRoutes from "./routes/voiceRoutes.js";
import videoRoutes from "./routes/videoRoutes.js";

// 1. Load secret API keys from the .env file into process.env
dotenv.config();

// 2. Create our Express app
const app = express();
const PORT = process.env.PORT || 5000;

// Helper to get the exact folder path of this backend on your computer
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// 3. Make sure our organized storage folders always exist
// Remember the PDF rule: "Always keep a copy of the approved script and voice"
const storageFolders = [
  path.join(__dirname, "storage", "scripts"),
  path.join(__dirname, "storage", "audio"),
  path.join(__dirname, "storage", "photos"),
  path.join(__dirname, "storage", "videos"),
];

for (const folder of storageFolders) {
  if (!fs.existsSync(folder)) {
    fs.mkdirSync(folder, { recursive: true });
  }
}

// 4. Middlewares (Helpers that run before every request)
// - cors(): Lets our React website talk to this backend without browser errors
// - express.json(): Lets our backend read JSON data sent from React
app.use(cors());
app.use(express.json());

// - express.static(): Lets React play saved audio (.mp3) and final video (.mp4) files
app.use("/storage", express.static(path.join(__dirname, "storage")));

// ============================================================================
// TEST ROUTE (Phase 1): Check if Backend and API keys are ready
// ============================================================================
app.get("/api/health", (req, res) => {
  res.json({
    status: "ok",
    message: "Backend is running and connected to React!",
    keysConfigured: {
      groq: Boolean(process.env.GROQ_API_KEY),
      gemini: Boolean(process.env.GEMINI_API_KEY),
      elevenlabs: Boolean(process.env.ELEVENLABS_API_KEY),
    },
  });
});

// ============================================================================
// STEP ROUTES
// ============================================================================
// Phase 3: Script Generation (Groq + Gemini) & Script Approval Storage
app.use("/api/script", scriptRoutes);

// Phase 4: Voice Generation (ElevenLabs + Gemini Natural TTS) & Voice Approval Storage
app.use("/api/voice", voiceRoutes);

// Phase 5: Photo Upload + Talking Video Generation & Async Status Polling
app.use("/api/video", videoRoutes);

// ============================================================================
// PRODUCTION FRONTEND SERVING (Single-service deploy on Render)
// ============================================================================
const frontendDistPath = path.join(__dirname, "..", "frontend", "dist");
if (process.env.NODE_ENV === "production" && fs.existsSync(frontendDistPath)) {
  app.use(express.static(frontendDistPath));

  app.get("*", (req, res, next) => {
    if (req.path.startsWith("/api") || req.path.startsWith("/storage")) {
      return next();
    }
    return res.sendFile(path.join(frontendDistPath, "index.html"));
  });
}

// 5. Start listening for requests
app.listen(PORT, () => {
  console.log(`✅ Backend server is running at http://localhost:${PORT}`);
});
