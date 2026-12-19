// ============================================================================
// routes/videoRoutes.js — API ENDPOINTS FOR STEP 3B (PHOTO UPLOAD & VIDEO)
// ============================================================================
// Why does this file use two routes (POST /generate + GET /status/:jobId)?
// Because AI video rendering takes 30 seconds to 2 minutes!
// If a single HTTP request waits 2 minutes, browsers often time out.
// Instead:
//   1. POST /api/video/generate --> Uploads photo, starts AI job in background,
//      and IMMEDIATELY returns a { jobId } in <100ms!
//   2. GET /api/video/status/:jobId --> React checks every 3 seconds to show
//      live progress messages until status === "completed"!
// ============================================================================

import express from "express";
import multer from "multer";
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";
import { generateTalkingVideo } from "../services/videoService.js";

const router = express.Router();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const BASE_BACKEND_DIR = path.join(__dirname, "..");
const SCRIPTS_DIR = path.join(BASE_BACKEND_DIR, "storage", "scripts");
const PHOTOS_DIR = path.join(BASE_BACKEND_DIR, "storage", "photos");
const VIDEOS_DIR = path.join(BASE_BACKEND_DIR, "storage", "videos");

// In-memory job tracker for active video renders
const videoJobs = new Map();

function sanitizeId(rawId) {
  if (!rawId || typeof rawId !== "string") return "";
  return rawId.replace(/[^a-zA-Z0-9_-]/g, "");
}

// Configure Multer to save uploaded face photos cleanly inside storage/photos/
const uploadStorage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, PHOTOS_DIR);
  },
  filename: (req, file, cb) => {
    const ext = path.extname(file.originalname || ".jpg").toLowerCase() || ".jpg";
    const safeExt = [".jpg", ".jpeg", ".png", ".webp"].includes(ext) ? ext : ".jpg";
    cb(null, `upload_${Date.now()}${safeExt}`);
  },
});

const upload = multer({
  storage: uploadStorage,
  limits: { fileSize: 10 * 1024 * 1024 }, // Max 10 MB photo
});

// ============================================================================
// ROUTE 1: POST /api/video/generate
// Receives uploaded face photo + projectId, pairs with approved voice, starts job
// ============================================================================
router.post("/generate", upload.single("photo"), async (req, res) => {
  try {
    const safeProjectId = sanitizeId(req.body?.projectId);

    if (!safeProjectId) {
      return res.status(400).json({
        error: "Missing projectId. Please approve your script and voice first.",
      });
    }

    if (!req.file) {
      return res.status(400).json({
        error: "Please upload a clear face photo first.",
      });
    }

    // Load project record and verify that an APPROVED voice file exists!
    const projectJsonPath = path.join(SCRIPTS_DIR, `${safeProjectId}.json`);
    if (!fs.existsSync(projectJsonPath)) {
      return res.status(404).json({
        error: "Project record not found. Please approve your script first.",
      });
    }

    const projectRecord = JSON.parse(fs.readFileSync(projectJsonPath, "utf-8"));
    if (!projectRecord.approvedAudioFile) {
      return res.status(400).json({
        error: "Voice is not approved yet. Please approve the voice recording first.",
      });
    }

    const approvedAudioFullPath = path.join(
      BASE_BACKEND_DIR,
      projectRecord.approvedAudioFile
    );
    if (!fs.existsSync(approvedAudioFullPath)) {
      return res.status(404).json({
        error: "Approved voice file missing on server. Please regenerate and approve voice.",
      });
    }

    // Rename uploaded photo cleanly to match projectId
    const photoExt = path.extname(req.file.filename) || ".jpg";
    const finalPhotoName = `${safeProjectId}_face${photoExt}`;
    const finalPhotoPath = path.join(PHOTOS_DIR, finalPhotoName);
    fs.renameSync(req.file.path, finalPhotoPath);

    // Create a background job ID
    const jobId = `job_${safeProjectId}_${Date.now()}`;
    videoJobs.set(jobId, {
      jobId,
      projectId: safeProjectId,
      status: "processing",
      stepMessage: "Saved face photo. Preparing photo + approved voice for AI model...",
      startedAt: Date.now(),
      videoUrl: null,
      savedVideoPath: null,
      videoProviderUsed: null,
      error: null,
    });

    const parsedDuration = Number(req.body?.audioDuration) || 0;

    // Run heavy AI video generation asynchronously in the background!
    (async () => {
      try {
        const { videoBuffer, providerUsed } = await generateTalkingVideo(
          finalPhotoPath,
          approvedAudioFullPath,
          (progressMsg) => {
            const current = videoJobs.get(jobId);
            if (current) {
              current.stepMessage = progressMsg;
            }
          },
          { audioDuration: parsedDuration }
        );

        // Save finished .mp4 video permanently in storage/videos/
        const finalVideoName = `${safeProjectId}_final.mp4`;
        const finalVideoPath = path.join(VIDEOS_DIR, finalVideoName);
        fs.writeFileSync(finalVideoPath, videoBuffer);

        // Update project JSON metadata with final video info
        const latestRecord = JSON.parse(fs.readFileSync(projectJsonPath, "utf-8"));
        latestRecord.uploadedPhotoFile = `storage/photos/${finalPhotoName}`;
        latestRecord.finalVideoFile = `storage/videos/${finalVideoName}`;
        latestRecord.videoProviderUsed = providerUsed;
        latestRecord.videoCompletedAt = new Date().toISOString();
        fs.writeFileSync(projectJsonPath, JSON.stringify(latestRecord, null, 2), "utf-8");

        console.log(`🎬 Completed talking video for ${safeProjectId} via ${providerUsed}`);

        videoJobs.set(jobId, {
          ...videoJobs.get(jobId),
          status: "completed",
          stepMessage: "Talking video completed!",
          videoUrl: `/storage/videos/${finalVideoName}?t=${Date.now()}`,
          savedVideoPath: `storage/videos/${finalVideoName}`,
          videoProviderUsed: providerUsed,
        });
      } catch (bgError) {
        console.error(`❌ Video job ${jobId} failed:`, bgError.message);
        videoJobs.set(jobId, {
          ...videoJobs.get(jobId),
          status: "failed",
          stepMessage: "Video generation failed.",
          error: bgError.message || "Failed to create talking video.",
        });
      }
    })();

    // Reply immediately so the browser never times out!
    return res.json({
      jobId,
      status: "processing",
    });
  } catch (error) {
    console.error("❌ Video start error:", error.message);
    return res.status(500).json({
      error: error.message || "Could not start video generation.",
    });
  }
});

// ============================================================================
// ROUTE 2: GET /api/video/status/:jobId
// Polled by React every 3 seconds to update progress bar & fetch finished .mp4
// ============================================================================
router.get("/status/:jobId", (req, res) => {
  const job = videoJobs.get(req.params.jobId);
  if (!job) {
    return res.status(404).json({ error: "Video job not found." });
  }

  return res.json({
    jobId: job.jobId,
    status: job.status,
    stepMessage: job.stepMessage,
    elapsedSeconds: Math.round((Date.now() - job.startedAt) / 1000),
    videoUrl: job.videoUrl,
    savedVideoPath: job.savedVideoPath,
    videoProviderUsed: job.videoProviderUsed,
    error: job.error,
  });
});

export default router;
