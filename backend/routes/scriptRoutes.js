// ============================================================================
// routes/scriptRoutes.js — API ENDPOINTS FOR STEP 1 & STEP 2 (SCRIPT)
// ============================================================================
// Endpoints inside this file:
//   1. POST /api/script/generate  --> Asks Groq or Gemini to write a draft script
//   2. POST /api/script/approve   --> Saves the exact user-approved script on disk
// ============================================================================

import express from "express";
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";
import { generateTechScript } from "../services/llmService.js";

const router = express.Router();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const SCRIPTS_STORAGE_DIR = path.join(__dirname, "..", "storage", "scripts");

/**
 * Helper to sanitize projectId so it only contains safe letters/numbers/underscores
 */
function sanitizeId(rawId) {
  if (!rawId || typeof rawId !== "string") return "";
  return rawId.replace(/[^a-zA-Z0-9_-]/g, "");
}

// ============================================================================
// ROUTE 1: POST /api/script/generate
// Called when user clicks "Generate Script" (Step 1) or "Try Again" (Step 2)
// ============================================================================
router.post("/generate", async (req, res) => {
  try {
    const { topic, model, provider, length, tone } = req.body;
    const selectedModel = model || provider || "auto";

    if (!topic || !topic.trim()) {
      return res.status(400).json({ error: "Please enter a video topic first." });
    }

    // Ask our LLM service (Groq / Gemini) to write the script
    const result = await generateTechScript(topic.trim(), selectedModel, { length, tone });

    return res.json({
      script: result.script,
      providerUsed: result.providerUsed,
    });
  } catch (error) {
    console.error("❌ Script generation error:", error.message);
    return res.status(500).json({
      error: error.message || "Failed to generate script. Check your API keys in backend/.env.",
    });
  }
});

// ============================================================================
// ROUTE 2: POST /api/script/approve
// Called ONLY when the user reads the script and clicks "Approve Script"
// PDF Rule: "Always keep a copy of the approved script... so the final video
// matches exactly what the person agreed to."
// ============================================================================
router.post("/approve", async (req, res) => {
  try {
    const { projectId: existingId, topic, script, providerUsed, model } = req.body;

    if (!script || !script.trim()) {
      return res.status(400).json({ error: "Cannot approve an empty script." });
    }

    // Reuse existing projectId if user went back to edit, otherwise create a new one
    const safeExistingId = sanitizeId(existingId);
    const projectId = safeExistingId || `project_${Date.now()}`;

    // Preserve existing engine/voiceId if re-approving an existing project
    const jsonFilePath = path.join(SCRIPTS_STORAGE_DIR, `${projectId}.json`);
    const existingRecord = fs.existsSync(jsonFilePath)
      ? JSON.parse(fs.readFileSync(jsonFilePath, "utf-8"))
      : {};

    const approvalRecord = {
      ...existingRecord,
      projectId,
      topic: (topic || "").trim(),
      approvedScript: script.trim(),
      model: model || existingRecord.model || "auto",
      providerUsed: providerUsed || "Unknown",
      approvedAt: new Date().toISOString(),
    };

    // Save both a JSON record (for Phase 4 & 5 backend routes) and a .txt copy (easy to inspect!)
    const txtFilePath = path.join(SCRIPTS_STORAGE_DIR, `${projectId}.txt`);

    fs.writeFileSync(jsonFilePath, JSON.stringify(approvalRecord, null, 2), "utf-8");
    fs.writeFileSync(txtFilePath, approvalRecord.approvedScript, "utf-8");

    console.log(`✅ Saved approved script for ${projectId}`);

    return res.json({
      status: "approved",
      projectId,
      approvedScript: approvalRecord.approvedScript,
      savedFile: `storage/scripts/${projectId}.txt`,
    });
  } catch (error) {
    console.error("❌ Script approval save error:", error.message);
    return res.status(500).json({
      error: "Failed to save approved script on the server.",
    });
  }
});

export default router;
