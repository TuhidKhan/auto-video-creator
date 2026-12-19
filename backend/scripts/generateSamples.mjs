// One-time script to generate all 12 voice preview sample files
// into frontend/public/samples/ so UI previews never call any API at runtime.

import "dotenv/config";
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";
import { MsEdgeTTS, OUTPUT_FORMAT } from "msedge-tts";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const SAMPLES_DIR = path.join(__dirname, "..", "..", "frontend", "public", "samples");

if (!fs.existsSync(SAMPLES_DIR)) {
  fs.mkdirSync(SAMPLES_DIR, { recursive: true });
}

const SAMPLE_TEXT = "Hey everyone! Welcome back to the channel. Today we are testing something really cool.";

function wrapPcmInWavHeader(pcmBuffer, sampleRate = 24000) {
  const header = Buffer.alloc(44);
  header.write("RIFF", 0);
  header.writeUInt32LE(36 + pcmBuffer.length, 4);
  header.write("WAVE", 8);
  header.write("fmt ", 12);
  header.writeUInt32LE(16, 16);
  header.writeUInt16LE(1, 20);
  header.writeUInt16LE(1, 22);
  header.writeUInt32LE(sampleRate, 24);
  header.writeUInt32LE(sampleRate * 2, 28);
  header.writeUInt16LE(2, 32);
  header.writeUInt16LE(16, 34);
  header.write("data", 36);
  header.writeUInt32LE(pcmBuffer.length, 40);
  return Buffer.concat([header, pcmBuffer]);
}

async function generateEdgeSample(voiceId) {
  const tts = new MsEdgeTTS();
  await tts.setMetadata(voiceId, OUTPUT_FORMAT.AUDIO_24KHZ_48KBITRATE_MONO_MP3);
  const { audioStream } = tts.toStream(SAMPLE_TEXT);
  const chunks = [];
  for await (const chunk of audioStream) {
    chunks.push(chunk);
  }
  const outPath = path.join(SAMPLES_DIR, `edge_${voiceId}.mp3`);
  fs.writeFileSync(outPath, Buffer.concat(chunks));
  console.log("✅ Saved", path.basename(outPath));
}

async function generateGeminiSample(voiceName) {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  const url = "https://generativelanguage.googleapis.com/v1beta/models/gemini-3.8-flash-tts:generateContent";
  const res = await fetch(url, {
    method: "POST",
    headers: { "x-goog-api-key": apiKey, "Content-Type": "application/json" },
    body: JSON.stringify({
      contents: [{ parts: [{ text: SAMPLE_TEXT }] }],
      generationConfig: {
        responseModalities: ["AUDIO"],
        speechConfig: { voiceConfig: { prebuiltVoiceConfig: { voiceName } } },
      },
    }),
  });
  if (!res.ok) throw new Error(`Gemini ${voiceName} failed: ${res.status}`);
  const data = await res.json();
  const inline = data?.candidates?.[0]?.content?.parts?.[0]?.inlineData;
  const rateMatch = inline?.mimeType?.match(/rate=(\d+)/);
  const wav = wrapPcmInWavHeader(Buffer.from(inline.data, "base64"), rateMatch ? Number(rateMatch[1]) : 24000);
  const outPath = path.join(SAMPLES_DIR, `gemini_${voiceName}.wav`);
  fs.writeFileSync(outPath, wav);
  console.log("✅ Saved", path.basename(outPath));
}

async function generateElevenLabsSamples(voiceIds) {
  const res = await fetch("https://api.elevenlabs.io/v1/voices");
  const data = await res.json();
  for (const id of voiceIds) {
    const voice = data.voices.find((v) => v.voice_id === id);
    if (!voice?.preview_url) throw new Error(`No preview_url for ${id}`);
    const audioRes = await fetch(voice.preview_url);
    if (!audioRes.ok) throw new Error(`Failed downloading ${id}: ${audioRes.status}`);
    const buf = Buffer.from(await audioRes.arrayBuffer());
    const outPath = path.join(SAMPLES_DIR, `elevenlabs_${id}.mp3`);
    fs.writeFileSync(outPath, buf);
    console.log("✅ Saved", path.basename(outPath));
  }
}

async function main() {
  const edgeVoices = ["en-US-AriaNeural", "en-US-JennyNeural", "en-US-GuyNeural", "en-US-AndrewNeural"];
  for (const v of edgeVoices) await generateEdgeSample(v);

  const geminiVoices = ["Kore", "Aoede", "Puck", "Charon"];
  for (const v of geminiVoices) await generateGeminiSample(v);

  const elevenVoices = [
    "EXAVITQu4vr4xnSDxMaL",
    "FGY2WhTYpPnrIDTdsKH5",
    "JBFqnCBsd6RMkjVDRZzb",
    "IKne3meq5aSn9XLyUdCD",
  ];
  await generateElevenLabsSamples(elevenVoices);
  console.log("🎉 All 12 sample files generated in frontend/public/samples/");
}

main().catch((err) => {
  console.error("❌ Error:", err);
  process.exit(1);
});
