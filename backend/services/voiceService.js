// ============================================================================
// services/voiceService.js — TURNS APPROVED SCRIPT INTO NATURAL HUMAN VOICE
// ============================================================================
// Supports 3 voice engines chosen explicitly by the user:
//   - "edge"       : Microsoft Edge TTS (free, no API key required, default)
//   - "gemini"     : Google Gemini Natural TTS (uses GEMINI_API_KEY)
//   - "elevenlabs" : ElevenLabs TTS (uses ELEVENLABS_API_KEY, only when chosen)
//
// No silent fallback: if the chosen engine fails, a clear error is returned so
// the user can pick another engine in Settings.
// ============================================================================

import { MsEdgeTTS, OUTPUT_FORMAT } from "msedge-tts";

/**
 * Helper: Wraps raw 16-bit Mono PCM audio bytes from Gemini into a standard
 * 44-byte WAV file header so every browser <audio> player and video AI can play it.
 */
function wrapPcmInWavHeader(pcmBuffer, sampleRate = 24000) {
  const numChannels = 1; // Mono voice recording
  const bitsPerSample = 16; // 16-bit audio
  const byteRate = (sampleRate * numChannels * bitsPerSample) / 8;
  const blockAlign = (numChannels * bitsPerSample) / 8;
  const dataSize = pcmBuffer.length;

  // Create the 44-byte WAV label
  const header = Buffer.alloc(44);
  header.write("RIFF", 0); // File type marker
  header.writeUInt32LE(36 + dataSize, 4); // Total file size minus 8 bytes
  header.write("WAVE", 8); // Audio format family
  header.write("fmt ", 12); // Format chunk marker
  header.writeUInt32LE(16, 16); // PCM format chunk size
  header.writeUInt16LE(1, 20); // AudioFormat = 1 (Linear PCM)
  header.writeUInt16LE(numChannels, 22);
  header.writeUInt32LE(sampleRate, 24);
  header.writeUInt32LE(byteRate, 28);
  header.writeUInt16LE(blockAlign, 32);
  header.writeUInt16LE(bitsPerSample, 34);
  header.write("data", 36); // Start of actual sound wave bytes
  header.writeUInt32LE(dataSize, 40);

  return Buffer.concat([header, pcmBuffer]);
}

// ============================================================================
// 1. MICROSOFT EDGE TTS (Free, no API key required)
// ============================================================================
async function callEdgeTTS(scriptText, voiceId = "en-US-AriaNeural") {
  const chosenVoice = voiceId || "en-US-AriaNeural";
  const tts = new MsEdgeTTS();
  await tts.setMetadata(chosenVoice, OUTPUT_FORMAT.AUDIO_24KHZ_48KBITRATE_MONO_MP3);
  const { audioStream } = tts.toStream(scriptText);

  const chunks = [];
  for await (const chunk of audioStream) {
    chunks.push(chunk);
  }

  const audioBuffer = Buffer.concat(chunks);
  if (!audioBuffer.length) {
    throw new Error("Microsoft Edge TTS returned empty audio.");
  }

  return {
    audioBuffer,
    extension: "mp3",
    providerUsed: `Edge TTS (${chosenVoice})`,
  };
}

// ============================================================================
// 2. ELEVENLABS TEXT-TO-SPEECH (Used only when user selects "elevenlabs")
// ============================================================================
async function callElevenLabsTTS(scriptText, voiceId = "EXAVITQu4vr4xnSDxMaL") {
  const apiKey = process.env.ELEVENLABS_API_KEY?.trim();
  if (!apiKey) {
    throw new Error(
      "ElevenLabs API key is not configured in backend/.env. Please add ELEVENLABS_API_KEY or switch to Edge TTS or Gemini TTS in Settings."
    );
  }

  const chosenVoice = voiceId || "EXAVITQu4vr4xnSDxMaL";

  const response = await fetch(
    `https://api.elevenlabs.io/v1/text-to-speech/${chosenVoice}`,
    {
      method: "POST",
      headers: {
        "xi-api-key": apiKey,
        "Content-Type": "application/json",
        Accept: "audio/mpeg",
      },
      body: JSON.stringify({
        text: scriptText,
        model_id: "eleven_multilingual_v2",
        voice_settings: {
          stability: 0.45,
          similarity_boost: 0.75,
        },
      }),
    }
  );

  if (!response.ok) {
    const errText = await response.text();
    throw new Error(`ElevenLabs error (${response.status}): ${errText}`);
  }

  const arrayBuffer = await response.arrayBuffer();
  return {
    audioBuffer: Buffer.from(arrayBuffer),
    extension: "mp3",
    providerUsed: "ElevenLabs TTS",
  };
}

// ============================================================================
// 3. GOOGLE GEMINI NATURAL TEXT-TO-SPEECH (Uses GEMINI_API_KEY)
// ============================================================================
async function callGeminiTTS(scriptText, voiceId = "Kore") {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey) {
    throw new Error(
      "GEMINI_API_KEY is missing in backend/.env. Please add it or switch to Edge TTS in Settings."
    );
  }

  const voiceName = voiceId || "Kore";

  const modelsToTry = [
    "gemini-3.8-flash-tts",
    "gemini-3.8-flash-lite-tts",
  ];
  let lastError = null;

  for (const modelName of modelsToTry) {
    const url = `https://generativelanguage.googleapis.com/v1beta/models/${modelName}:generateContent`;

    let response;
    try {
      response = await fetch(url, {
        method: "POST",
        headers: {
          "x-goog-api-key": apiKey,
          "Content-Type": "application/json",
        },
        // 25-second timeout prevents the server from hanging if a cloud model stalls
        signal: AbortSignal.timeout(25000),
        body: JSON.stringify({
          contents: [
            {
              parts: [{ text: scriptText }],
            },
          ],
          generationConfig: {
            responseModalities: ["AUDIO"],
            speechConfig: {
              voiceConfig: {
                prebuiltVoiceConfig: {
                  voiceName,
                },
              },
            },
          },
        }),
      });
    } catch (fetchErr) {
      lastError = new Error(`Gemini TTS (${modelName}) network/timeout error: ${fetchErr.message}`);
      continue;
    }

    if (!response.ok) {
      const errText = await response.text();
      lastError = new Error(`Gemini TTS (${modelName}) error (${response.status}): ${errText}`);
      continue;
    }

    const data = await response.json();
    const inlineAudio = data?.candidates?.[0]?.content?.parts?.[0]?.inlineData;

    if (inlineAudio?.data) {
      // Extract sample rate if specified (e.g., "audio/L16;codec=pcm;rate=24000")
      const rateMatch = inlineAudio.mimeType?.match(/rate=(\d+)/);
      const sampleRate = rateMatch ? Number(rateMatch[1]) : 24000;

      const pcmBuffer = Buffer.from(inlineAudio.data, "base64");
      const wavBuffer = wrapPcmInWavHeader(pcmBuffer, sampleRate);

      return {
        audioBuffer: wavBuffer,
        extension: "wav",
        providerUsed: `Gemini Natural Voice (${voiceName})`,
      };
    }
  }

  throw lastError || new Error("Gemini TTS returned empty audio.");
}

// ============================================================================
// 4. MAIN EXPORTED FUNCTION: Runs strictly the engine chosen by the user
// ============================================================================
export async function generateVoiceRecording(scriptText, { engine = "edge", voiceId } = {}) {
  if (engine === "elevenlabs") {
    return await callElevenLabsTTS(scriptText, voiceId);
  }
  if (engine === "gemini") {
    return await callGeminiTTS(scriptText, voiceId);
  }
  if (engine === "edge") {
    return await callEdgeTTS(scriptText, voiceId);
  }
  throw new Error(`Unknown voice engine "${engine}". Choose edge, gemini, or elevenlabs.`);
}
