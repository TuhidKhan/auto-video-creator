// ============================================================================
// routes/voiceRoutes.js — API ENDPOINTS FOR STEP 3A (VOICE RECORDING)
// ============================================================================
// Endpoints inside this file:
//   1. POST /api/voice/generate  --> Reads the saved approved script and creates voice audio
//   2. POST /api/voice/approve   --> Locks & saves the exact approved audio file on disk
// ============================================================================

import express from "express";
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";
import { generateVoiceRecording } from "../services/voiceService.js";

const router = express.Router();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const SCRIPTS_DIR = path.join(__dirname, "..", "storage", "scripts");
const AUDIO_DIR = path.join(__dirname, "..", "storage", "audio");

function sanitizeId(rawId) {
  if (!rawId || typeof rawId !== "string") return "";
  return rawId.replace(/[^a-zA-Z0-9_-]/g, "");
}

// ============================================================================
// ROUTE 1: POST /api/voice/generate
// Called when user clicks "Turn Script into Voice" or "Try Again"
// ============================================================================
router.post("/generate", async (req, res) => {
  try {
    const { projectId, engine: bodyEngine, voiceId: bodyVoiceId } = req.body;
    const safeId = sanitizeId(projectId);

    if (!safeId) {
      return res.status(400).json({
        error: "Missing projectId. Please approve your script in Step 2 first.",
      });
    }

    // Read the EXACT approved script from disk so it can never get out of sync!
    const projectJsonPath = path.join(SCRIPTS_DIR, `${safeId}.json`);
    if (!fs.existsSync(projectJsonPath)) {
      return res.status(404).json({
        error: "Approved script not found on server. Please approve your script again.",
      });
    }

    const projectRecord = JSON.parse(fs.readFileSync(projectJsonPath, "utf-8"));
    const scriptText = projectRecord.approvedScript;

    // Reuse saved engine/voiceId on Try Again if not overridden
    const engine = bodyEngine || projectRecord.engine || "edge";
    const voiceId = bodyVoiceId || projectRecord.voiceId;

    // Generate the voice audio using strictly the chosen engine & voiceId
    const { audioBuffer, extension, providerUsed } = await generateVoiceRecording(
      scriptText,
      { engine, voiceId }
    );

    // Save as a draft audio file until the user listens and clicks "Approve Voice"
    const draftFileName = `${safeId}_draft.${extension}`;
    const draftFilePath = path.join(AUDIO_DIR, draftFileName);
    fs.writeFileSync(draftFilePath, audioBuffer);

    // Remember engine, voiceId, and draft info inside the project record
    projectRecord.engine = engine;
    projectRecord.voiceId = voiceId;
    projectRecord.latestDraftAudio = `storage/audio/${draftFileName}`;
    projectRecord.latestDraftExtension = extension;
    projectRecord.voiceProviderUsed = providerUsed;
    fs.writeFileSync(projectJsonPath, JSON.stringify(projectRecord, null, 2), "utf-8");

    console.log(`🎙️ Generated draft voice for ${safeId} via ${providerUsed}`);

    // Note: ?t=timestamp prevents the browser from playing an old cached recording on "Try Again"!
    return res.json({
      audioUrl: `/storage/audio/${draftFileName}?t=${Date.now()}`,
      voiceProviderUsed: providerUsed,
      engine,
      voiceId,
    });
  } catch (error) {
    console.error("❌ Voice generation error:", error.message);
    return res.status(500).json({
      error: error.message || "Failed to generate voice recording.",
    });
  }
});

// ============================================================================
// ROUTE 2: POST /api/voice/approve
// Called ONLY when the user listens to the audio and clicks "Approve Voice"
// PDF Rule: "Once approved, save the audio file."
// ============================================================================
router.post("/approve", async (req, res) => {
  try {
    const { projectId } = req.body;
    const safeId = sanitizeId(projectId);

    if (!safeId) {
      return res.status(400).json({ error: "Missing projectId." });
    }

    const projectJsonPath = path.join(SCRIPTS_DIR, `${safeId}.json`);
    if (!fs.existsSync(projectJsonPath)) {
      return res.status(404).json({ error: "Project record not found." });
    }

    const projectRecord = JSON.parse(fs.readFileSync(projectJsonPath, "utf-8"));
    const ext = projectRecord.latestDraftExtension || "wav";
    const draftFilePath = path.join(AUDIO_DIR, `${safeId}_draft.${ext}`);

    if (!fs.existsSync(draftFilePath)) {
      return res.status(400).json({
        error: "No generated voice draft found to approve. Please generate voice first.",
      });
    }

    // Copy draft -> permanently approved audio file for Phase 5 (Talking Video)
    const approvedFileName = `${safeId}_approved.${ext}`;
    const approvedFilePath = path.join(AUDIO_DIR, approvedFileName);
    fs.copyFileSync(draftFilePath, approvedFilePath);

    // Record the approved audio path in our project JSON
    projectRecord.approvedAudioFile = `storage/audio/${approvedFileName}`;
    projectRecord.voiceApprovedAt = new Date().toISOString();
    fs.writeFileSync(projectJsonPath, JSON.stringify(projectRecord, null, 2), "utf-8");

    console.log(`✅ Saved approved voice for ${safeId}: ${approvedFileName}`);

    return res.json({
      status: "approved",
      approvedAudioUrl: `/storage/audio/${approvedFileName}?t=${Date.now()}`,
      savedAudioPath: `storage/audio/${approvedFileName}`,
    });
  } catch (error) {
    console.error("❌ Voice approval error:", error.message);
    return res.status(500).json({
      error: "Failed to save approved voice file on the server.",
    });
  }
});

export default router;
