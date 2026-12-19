// ============================================================================
// services/videoService.js — MAKES THE UPLOADED PHOTO TALK WITH APPROVED VOICE
// ============================================================================
// How does this service work?
// 1. Takes the user's uploaded face photo + the saved APPROVED voice recording.
// 2. If HEYGEN_API_KEY is configured in backend/.env, it can use HeyGen Cloud API.
// 3. Otherwise (100% Free Default), it connects to pre-trained Talking-Head
//    GPU models hosted on Hugging Face Spaces using @gradio/client, with
//    automatic failover across multiple free GPU models if one queue is busy!
// 4. Downloads the finished .mp4 video and returns the raw video Buffer so our
//    server can save it permanently in backend/storage/videos/.
// ============================================================================

import fs from "fs";
import { Client, handle_file } from "@gradio/client";

/**
 * Helper: Safely extracts the downloadable .mp4 URL from different Gradio Video outputs
 */
function extractGradioVideoUrl(resultData) {
  if (!Array.isArray(resultData) || resultData.length === 0) return null;
  const firstItem = resultData[0];

  if (!firstItem) return null;
  if (typeof firstItem === "string" && firstItem.startsWith("http")) {
    return firstItem;
  }
  if (firstItem?.video?.url) {
    return firstItem.video.url;
  }
  if (firstItem?.url) {
    return firstItem.url;
  }
  return null;
}

/**
 * Helper: Downloads a remote .mp4 URL into a Node.js Buffer
 */
async function downloadVideoBuffer(videoUrl, hfToken = "") {
  const headers = {};
  if (hfToken) {
    headers.Authorization = `Bearer ${hfToken}`;
  }

  const response = await fetch(videoUrl, { headers });
  if (!response.ok) {
    throw new Error(`Failed to download generated video (${response.status})`);
  }

  const arrayBuffer = await response.arrayBuffer();
  return Buffer.from(arrayBuffer);
}

// ============================================================================
// OPTION A: FREE HUGGING FACE GPU TALKING-HEAD MODELS (Auto-Failover Chain)
// ============================================================================
async function callHuggingFaceTalkingPhoto(photoPath, audioPath, onProgress, audioDuration = 0) {
  const hfToken = process.env.HUGGINGFACE_API_KEY?.trim() || "";
  const connectOptions = hfToken ? { hf_token: hfToken } : {};

  // List of live GPU-accelerated Hugging Face Spaces that turn Photo + Audio -> Talking Video
  const spacesToTry = [
    {
      name: "MoDA Fast Talking Head (Hugging Face GPU)",
      spaceId: "multimodalart/MoDA-fast-talking-head",
      endpoint: "/generate_motion",
      buildPayload: () => ({
        source_image_path: handle_file(photoPath),
        driving_audio_path: handle_file(audioPath),
        emotion_name: "None",
        cfg_scale: 1.2,
      }),
    },
    {
      name: "LeapTalk Talking Head (Hugging Face GPU)",
      spaceId: "hugging-apps/leaptalk-talking-head",
      endpoint: "/generate",
      maxSeconds: 20,
      buildPayload: () => ({
        portrait_image: handle_file(photoPath),
        speech_audio: handle_file(audioPath),
        max_seconds: 20,
        num_inference_steps: 2,
        guidance_scale: 1.0,
        seed: 42,
        auto_crop_face: true,
      }),
    },
    {
      name: "EchoMimic Portrait Animator (Hugging Face GPU)",
      spaceId: "fffiloni/EchoMimic",
      endpoint: "/generate_video",
      buildPayload: () => ({
        uploaded_img: handle_file(photoPath),
        uploaded_audio: handle_file(audioPath),
        width: 512,
        height: 512,
        length: 720,
        seed: 420,
        facemask_dilation_ratio: 0.1,
        facecrop_dilation_ratio: 0.5,
        context_frames: 12,
        context_overlap: 3,
        cfg: 2.5,
        steps: 20,
        sample_rate: 16000,
        fps: 24,
        device: "cuda",
      }),
    },
  ];

  const errors = [];

  for (const model of spacesToTry) {
    if (model.maxSeconds && audioDuration > model.maxSeconds) {
      const skipMsg = `${model.spaceId}: skipped (audio is ${Math.round(audioDuration)}s, model limit is ${model.maxSeconds}s)`;
      console.warn(`⚠️ ${skipMsg}`);
      onProgress(`Skipping ${model.name} (audio exceeds ${model.maxSeconds}s limit)...`);
      errors.push(skipMsg);
      continue;
    }
    try {
      onProgress(`Connecting to ${model.name}...`);
      const client = await Client.connect(model.spaceId, connectOptions);

      onProgress(
        `Animating face photo to match approved voice on ${model.name} (this takes ~30–90 seconds)...`
      );
      const result = await client.predict(model.endpoint, model.buildPayload());

      const remoteVideoUrl = extractGradioVideoUrl(result?.data);
      if (!remoteVideoUrl) {
        throw new Error(`${model.spaceId} finished without returning a video URL.`);
      }

      onProgress("Downloading finished .mp4 video to your local server...");
      const videoBuffer = await downloadVideoBuffer(remoteVideoUrl, hfToken);

      return {
        videoBuffer,
        providerUsed: model.name,
      };
    } catch (err) {
      console.warn(`⚠️ ${model.spaceId} failed, trying next model:`, err.message);
      errors.push(`${model.spaceId}: ${err.message}`);
    }
  }

  throw new Error(
    `All free Hugging Face talking-video GPU queues were busy or reached free quota. Details: ${errors.join(" | ")}`
  );
}

// ============================================================================
// OPTION B: HEYGEN CLOUD TALKING PHOTO API (Used if HEYGEN_API_KEY is added)
// ============================================================================
async function callHeyGenTalkingPhoto(photoPath, audioPath, onProgress) {
  const apiKey = process.env.HEYGEN_API_KEY?.trim();
  if (!apiKey) {
    throw new Error("HEYGEN_API_KEY is not configured.");
  }

  onProgress("Uploading face photo to HeyGen...");
  const photoMime = photoPath.toLowerCase().endsWith(".png")
    ? "image/png"
    : "image/jpeg";
  const photoRes = await fetch("https://upload.heygen.com/v1/talking_photo", {
    method: "POST",
    headers: {
      "x-api-key": apiKey,
      "Content-Type": photoMime,
    },
    body: fs.readFileSync(photoPath),
  });

  if (!photoRes.ok) {
    throw new Error(`HeyGen photo upload error (${photoRes.status}): ${await photoRes.text()}`);
  }
  const photoData = await photoRes.json();
  const talkingPhotoId = photoData?.data?.talking_photo_id;
  if (!talkingPhotoId) {
    throw new Error("HeyGen did not return a talking_photo_id.");
  }

  onProgress("Uploading approved voice recording to HeyGen...");
  const audioMime = audioPath.toLowerCase().endsWith(".mp3")
    ? "audio/mpeg"
    : "audio/x-wav";
  const audioRes = await fetch("https://upload.heygen.com/v1/asset", {
    method: "POST",
    headers: {
      "x-api-key": apiKey,
      "Content-Type": audioMime,
    },
    body: fs.readFileSync(audioPath),
  });

  if (!audioRes.ok) {
    throw new Error(`HeyGen audio upload error (${audioRes.status}): ${await audioRes.text()}`);
  }
  const audioData = await audioRes.json();
  const audioAssetId = audioData?.data?.id;

  onProgress("Starting HeyGen talking video render...");
  const genRes = await fetch("https://api.heygen.com/v2/video/generate", {
    method: "POST",
    headers: {
      "x-api-key": apiKey,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      video_inputs: [
        {
          character: {
            type: "talking_photo",
            talking_photo_id: talkingPhotoId,
          },
          voice: {
            type: "audio",
            audio_asset_id: audioAssetId,
          },
        },
      ],
      dimension: { width: 720, height: 720 },
    }),
  });

  if (!genRes.ok) {
    throw new Error(`HeyGen video generate error (${genRes.status}): ${await genRes.text()}`);
  }
  const genData = await genRes.json();
  const videoId = genData?.data?.video_id;

  // Poll HeyGen until status === "completed"
  for (let attempt = 1; attempt <= 60; attempt++) {
    await new Promise((resolve) => setTimeout(resolve, 5000));
    onProgress(`HeyGen rendering talking video... (check #${attempt})`);

    const statusRes = await fetch(
      `https://api.heygen.com/v1/video_status.get?video_id=${videoId}`,
      { headers: { "x-api-key": apiKey } }
    );
    const statusData = await statusRes.json();
    const status = statusData?.data?.status;

    if (status === "completed" && statusData?.data?.video_url) {
      onProgress("Downloading finished HeyGen .mp4 video...");
      const videoBuffer = await downloadVideoBuffer(statusData.data.video_url);
      return {
        videoBuffer,
        providerUsed: "HeyGen Talking Photo Cloud",
      };
    }

    if (status === "failed") {
      throw new Error(
        `HeyGen video rendering failed: ${JSON.stringify(statusData?.data?.error)}`
      );
    }
  }

  throw new Error("HeyGen video rendering timed out after 5 minutes.");
}

// ============================================================================
// MAIN EXPORTED FUNCTION: Uses HeyGen if key set, otherwise free Hugging Face
// ============================================================================
export async function generateTalkingVideo(
  photoPath,
  audioPath,
  onProgress = () => {},
  { audioDuration = 0 } = {}
) {
  const hasHeyGenKey = Boolean(process.env.HEYGEN_API_KEY?.trim());

  if (hasHeyGenKey) {
    try {
      return await callHeyGenTalkingPhoto(photoPath, audioPath, onProgress);
    } catch (heyGenErr) {
      console.warn(
        "⚠️ HeyGen failed, falling back to free Hugging Face GPU models:",
        heyGenErr.message
      );
    }
  }

  return await callHuggingFaceTalkingPhoto(photoPath, audioPath, onProgress, audioDuration);
}
