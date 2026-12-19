# Auto Video Creator — Explained in Simple English

This guide explains how your **Auto Video Creator** project works from start to finish. Every technical word is explained in a few simple words.

---

## 1. Project Flow (From Topic to Final Video)

1. **Enter a Topic (Step 1):** You type a tech topic, pick a video length (`30s`, `60s`, `90s`), pick a tone (`Casual`, `Excited`, `Serious`), and click **Generate Script**.
   * **Backend route:** `POST /api/script/generate` writes a spoken script using AI.
2. **Review or Retry Script (Step 2):** You read or edit the script on screen, click **Try Again** if you want a new one, or click **Approve Script** when you like it.
   * **Backend route:** `POST /api/script/approve` saves your exact approved script on the server and gives your project a unique `projectId` (a tracking ID).
3. **Generate Voiceover (Step 3):** You pick a voice style (`energetic`, `calm`, `friendly`) and click **Generate Voiceover** to hear the script read out loud.
   * **Backend route:** `POST /api/voice/generate` reads your saved script and creates a draft voice file (`.wav` or `.mp3`).
4. **Approve Voiceover (Step 3):** You listen to the audio player and click **Approve Voice** (or **Try Again** for a fresh take).
   * **Backend route:** `POST /api/voice/approve` locks and saves a permanent copy of your approved voice file.
5. **Upload Presenter Photo (Step 4):** You pick a clear face photo from your computer, preview it, and click **Generate Talking Video**.
   * **Backend route:** `POST /api/video/generate` saves your photo and starts a background AI video job, returning a `jobId` (a ticket number) right away.
6. **Watch & Download Final Video (Step 5):** The website checks the job every 3 seconds, shows live progress messages, and plays your finished `.mp4` video with a **Download Video** button.
   * **Backend route:** `GET /api/video/status/:jobId` reports progress until the video is saved and ready at `/storage/videos/<projectId>_final.mp4`.

---

## 2. Tools & Models Used

| Job | Tool / Model (Exact Name in Code) | Why It Is Used |
| :--- | :--- | :--- |
| **Website UI (Frontend)** | `react` (`^18.3.1`) | Builds the interactive 5-step screens, buttons, and audio/video players. |
| **Frontend Build & Proxy** | `vite` (`^6.0.5`) | Runs the fast React dev server and forwards `/api` and `/storage` requests to the backend. |
| **Styling & Icons** | `tailwindcss` (`^4.3.5`), `lucide-react` (`^1.94.0`) | Styles the clean cards, spacing, and buttons, and provides icons like checkmarks and spinners. |
| **Backend Server** | `express` (`^4.21.2`) | Runs the Node.js server on port `5000`, handles API routes, and serves saved audio/video files. |
| **Photo Upload Handler** | `multer` (`^1.4.5-lts.1`) | Reads uploaded image files (`FormData`) from React and saves them into `backend/storage/photos/`. |
| **Talking-Head Client** | `@gradio/client` (`^2.9.0`) | Connects our Node.js backend to free Hugging Face GPU Spaces to animate photos. |
| **Script Writer (Primary)** | Groq: `openai/gpt-oss-120b`, `qwen/qwen3.8-27b`, `openai/gpt-oss-20b` | Writes natural, human-sounding tech review scripts very quickly. |
| **Script Writer (Backup)** | Google Gemini: `gemini-3.5-flash-lite`, `gemini-3.5-flash`, `gemini-3.8-flash` | Automatically takes over if Groq fails or runs out of free quota. |
| **Voiceover (Optional)** | ElevenLabs: `eleven_multilingual_v2` (voices: `JBFqnCBsd6RMkjVDRZzb` George, `onwK4e9ZLuTAKqWW03F9` Daniel, `EXAVITQu4vr4xnSDxMaL` Sarah) | Turns the approved script into a realistic `.mp3` human voice when `ELEVENLABS_API_KEY` is set. |
| **Voiceover (Default / Backup)** | Google Gemini TTS: `gemini-3.8-flash-tts`, `gemini-3.8-flash-lite-tts` (voices: `Puck`, `Charon`, `Aoede`) | Creates natural human speech (`.wav`) using your existing `GEMINI_API_KEY` if ElevenLabs is not set or runs out of credits. |
| **Talking Video (Free GPU Order)** | 1. `multimodalart/MoDA-fast-talking-head`<br>2. `hugging-apps/leaptalk-talking-head`<br>3. `fffiloni/EchoMimic` | Animates the uploaded face photo so the mouth and head match the approved voice. Tries #1 first, then #2, then #3 if a queue is busy. |
| **Talking Video (Optional Cloud)** | HeyGen API (`https://upload.heygen.com/v1/...` and `https://api.heygen.com/v2/video/generate`) | Paid/trial cloud talking-photo service used first if `HEYGEN_API_KEY` is added in `backend/.env`. |

---

## 3. Folder Structure

```text
Gen4 video creater/                  — Main project folder
├── PROJECT_REPORT_AND_GUIDE.md      — Mentor submission notes and interview cheat-sheet
├── PROJECT_EXPLAINED.md             — This beginner-friendly guide
│
├── backend/                         — Server folder (the brain that talks to AI & saves files)
│   ├── .env                         — Holds your secret API keys (never shared)
│   ├── .env.example                 — Template showing which API keys the project needs
│   ├── .gitignore                   — Tells Git to ignore secrets (.env), node_modules, and saved media
│   ├── package.json                 — Lists backend packages (express, multer, cors, dotenv, @gradio/client)
│   ├── package-lock.json            — Locks exact backend package versions
│   ├── server.js                    — Main backend file; starts port 5000 and connects all routes
│   ├── routes/                      — Folder for API endpoints (URLs React can call)
│   │   ├── README.txt               — Quick note listing the route files
│   │   ├── scriptRoutes.js          — Handles /api/script/generate and /api/script/approve
│   │   ├── voiceRoutes.js           — Handles /api/voice/generate and /api/voice/approve
│   │   └── videoRoutes.js           — Handles /api/video/generate and /api/video/status/:jobId
│   ├── services/                    — Folder for functions that talk to external AI services
│   │   ├── README.txt               — Quick note listing the service files
│   │   ├── llmService.js            — Talks to Groq and Gemini to write clean scripts
│   │   ├── voiceService.js          — Talks to ElevenLabs or Gemini TTS to create audio
│   │   └── videoService.js          — Talks to HeyGen or Hugging Face Spaces to make the video
│   └── storage/                     — Folder where approved files are saved on your computer
│       ├── scripts/                 — Stores approved scripts as .txt and .json project records
│       ├── audio/                   — Stores draft and approved voice recordings (.wav / .mp3)
│       ├── photos/                  — Stores uploaded presenter face photos
│       └── videos/                  — Stores finished talking-head .mp4 videos
│
└── frontend/                        — Website folder (what the user sees and clicks)
    ├── .gitignore                   — Tells Git to ignore node_modules and build output
    ├── index.html                   — Single HTML page that loads the Inter font and React app
    ├── package.json                 — Lists frontend packages (react, tailwindcss, lucide-react, vite)
    ├── package-lock.json            — Locks exact frontend package versions
    ├── vite.config.js               — Configures Vite and forwards /api and /storage to port 5000
    └── src/                         — React source code folder
        ├── main.jsx                 — Starts React and puts <App /> into index.html
        ├── App.jsx                  — Main controller; tracks the 5 steps, data, and API calls
        ├── App.css                  — Loads Tailwind CSS and sets the Inter font
        └── components/              — Reusable UI parts and the 5 step screens
            ├── ui.jsx               — Simple button, card, textarea, badge, and skeleton pieces
            ├── SidebarStepper.jsx   — Left sidebar showing progress across the 5 steps
            ├── Step1Topic.jsx       — Screen 1: topic input, example chips, length, and tone
            ├── Step2Script.jsx      — Screen 2: skeleton loader, editable script box, Approve / Try Again
            ├── Step3Voice.jsx       — Screen 3: voice tone picker, audio player, Approve / Try Again
            ├── Step4Photo.jsx       — Screen 4: drag-and-drop photo upload and face preview
            └── Step5Video.jsx       — Screen 5: live render progress, video player, and Download button
```

---

## 4. Request Journey (Step-by-Step for Every Main Button)

### Button 1: **Generate Script** (Step 1 → Step 2)
1. **Button click in React:** In `frontend/src/components/Step1Topic.jsx`, `handleSubmit` stops page reload and calls `onGenerateScript()`.
2. **The `fetch` call:** In `frontend/src/App.jsx`, `handleGenerateScript` sends a `POST` request to `/api/script/generate` with `{ topic, provider: "auto", length, tone }`.
3. **The Vite proxy:** `frontend/vite.config.js` sees `/api` and forwards the request from port `5173` to `http://localhost:5000`.
4. **The backend route:** `backend/server.js` sends `/api/script` to `backend/routes/scriptRoutes.js`, where `router.post("/generate")` checks the topic and calls `generateTechScript()`.
5. **The service & external API:** `backend/services/llmService.js` runs `generateTechScript()` → `callGroq()` (sends prompt to `https://api.groq.com/openai/v1/chat/completions`), and falls back to `callGemini()` (`https://generativelanguage.googleapis.com/v1beta/...`) if Groq fails.
6. **Back to the screen:** `llmService.js` cleans symbols with `cleanScriptForVoice()`, the route sends `{ script, providerUsed }`, and `handleGenerateScript` in `App.jsx` shows the script inside the editable box on Step 2.

### Button 2: **Approve Script** (Step 2 → Step 3)
1. **Button click in React:** In `frontend/src/components/Step2Script.jsx`, clicking **Approve Script** calls `onApproveScript()`.
2. **The `fetch` call:** In `frontend/src/App.jsx`, `handleApproveScript` sends `{ projectId, topic, script: draftScript, providerUsed }` to `POST /api/script/approve`.
3. **The Vite proxy:** `frontend/vite.config.js` forwards `/api/script/approve` to `http://localhost:5000`.
4. **The backend route:** In `backend/routes/scriptRoutes.js`, `router.post("/approve")` creates a `projectId` (like `project_1797508460604`) if none exists yet.
5. **Saving on disk (no external AI API):** The route writes `<projectId>.json` and `<projectId>.txt` inside `backend/storage/scripts/` using `fs.writeFileSync`.
6. **Back to the screen:** The route returns `{ status: "approved", projectId, approvedScript }`, and `handleApproveScript` in `App.jsx` saves `projectId`, clears old audio/video, and moves to Step 3 (Voice).

### Button 3: **Generate Voiceover** (Step 3)
1. **Button click in React:** In `frontend/src/components/Step3Voice.jsx`, clicking **Generate Voiceover** (or **Try Again**) calls `onGenerateVoice()`.
2. **The `fetch` call:** In `frontend/src/App.jsx`, `handleGenerateVoice` sends `{ projectId, voiceStyle }` to `POST /api/voice/generate`.
3. **The Vite proxy:** `frontend/vite.config.js` forwards the call to `http://localhost:5000`.
4. **The backend route:** In `backend/routes/voiceRoutes.js`, `router.post("/generate")` reads the exact `approvedScript` from `backend/storage/scripts/<projectId>.json` and calls `generateVoiceRecording()`.
5. **The service & external API:** `backend/services/voiceService.js` runs `generateVoiceRecording()`. If `ELEVENLABS_API_KEY` is set, it calls `callElevenLabsTTS()` (`https://api.elevenlabs.io/v1/text-to-speech/...`). Otherwise (or on error), it calls `callGeminiTTS()` (`gemini-3.8-flash-tts`) and wraps raw audio with `wrapPcmInWavHeader()`.
6. **Back to the screen:** `voiceRoutes.js` saves `<projectId>_draft.wav` (or `.mp3`) in `backend/storage/audio/` and returns `{ audioUrl: "/storage/audio/...?t=..." }`. `App.jsx` puts that URL into the `<audio>` player on Step 3.

### Button 4: **Generate Talking Video** (Step 4 → Step 5)
1. **Button click in React:** In `frontend/src/components/Step4Photo.jsx`, `handleSubmit` calls `onGenerateVideo()`.
2. **The `fetch` call:** In `frontend/src/App.jsx`, `handleCreateVideo` packs `projectId` and the `selectedPhoto` file into `FormData` (a special package for files) and sends it to `POST /api/video/generate`.
3. **The Vite proxy:** `frontend/vite.config.js` forwards the multipart file upload to `http://localhost:5000`.
4. **The backend route:** In `backend/routes/videoRoutes.js`, `upload.single("photo")` (`multer`) saves the photo to `backend/storage/photos/`, creates a `jobId`, immediately replies `{ jobId, status: "processing" }`, and starts `generateTalkingVideo()` in the background.
5. **The service & external API:** `backend/services/videoService.js` runs `generateTalkingVideo()`. It uses `callHeyGenTalkingPhoto()` if `HEYGEN_API_KEY` is set, or `callHuggingFaceTalkingPhoto()`, which uses `@gradio/client` (`Client.connect` and `client.predict`) to try `multimodalart/MoDA-fast-talking-head`, then `hugging-apps/leaptalk-talking-head`, then `fffiloni/EchoMimic`, and downloads the `.mp4`.
6. **Back to the screen:** While the background job runs, `App.jsx` uses `setInterval` every 3 seconds to call `GET /api/video/status/:jobId`. Once `status === "completed"`, `videoRoutes.js` has saved `<projectId>_final.mp4` in `backend/storage/videos/`, and `App.jsx` displays it in the `<video>` player on Step 5.

---

## 5. Eight Most Important Code Pieces Explained

### 1. The Vite Proxy (`frontend/vite.config.js`)
```js
proxy: {
  "/api": "http://localhost:5000",
  "/storage": "http://localhost:5000",
}
```
* **What it does:** React runs on port `5173`, while your backend runs on port `5000`.
* **Why it matters:** This rule lets React simply fetch `"/api/..."` or load `"/storage/..."` without typing `http://localhost:5000` everywhere.

### 2. The `fetch` API Call (`frontend/src/App.jsx`, `handleGenerateScript`)
```js
const response = await fetch("/api/script/generate", {
  method: "POST",
  headers: { "Content-Type": "application/json" },
  body: JSON.stringify({ topic, provider: "auto", length: scriptLength, tone: scriptTone }),
});
```
* **What it does:** Sends your topic, length, and tone as JSON text to the backend and waits (`await`) for the reply.
* **Why it matters:** React never talks to Groq or Gemini directly, so your secret API keys stay safe on the server.

### 3. Prompt Builder & Voice Text Cleaner (`backend/services/llmService.js`)
```js
function buildSystemPrompt({ length = "30s", tone = "Casual" } = {}) { ... }
function cleanScriptForVoice(rawText) { ... }
```
* **What it does:** `buildSystemPrompt` tells the AI how many words to write (`75`, `150`, or `225`) and what tone to use. `cleanScriptForVoice` strips `[brackets]`, `**bold**`, and `<think>` tags.
* **Why it matters:** Voice AI tries to read symbols or stage notes out loud, so cleaning the text makes the voiceover sound human.

### 4. Groq-to-Gemini Auto-Fallback (`backend/services/llmService.js`, `generateTechScript`)
```js
try {
  return await callGroq(topic, options);
} catch (groqError) {
  const geminiResult = await callGemini(topic, options);
  return { script: geminiResult.script, providerUsed: `${geminiResult.providerUsed} (Auto-Fallback)` };
}
```
* **What it does:** Tries Groq first; if Groq throws an error or hits a free limit, `catch` automatically switches to Google Gemini.
* **Why it matters:** The user gets their script without seeing a crash even if one AI provider is down.

### 5. The 44-Byte WAV Header Builder (`backend/services/voiceService.js`, `wrapPcmInWavHeader`)
```js
const header = Buffer.alloc(44);
header.write("RIFF", 0);
header.write("WAVE", 8);
...
return Buffer.concat([header, pcmBuffer]);
```
* **What it does:** Google Gemini TTS sends back raw sound numbers (`pcmBuffer`) with no file label. This function attaches a tiny 44-byte `RIFF/WAVE` label to the front.
* **Why it matters:** Without that 44-byte header, browsers and video AI tools cannot recognize or play the `.wav` file.

### 6. Static File Serving (`backend/server.js`)
```js
app.use("/storage", express.static(path.join(__dirname, "storage")));
```
* **What it does:** Tells Express to share files inside `backend/storage/` at the `/storage/...` web path.
* **Why it matters:** That is how the `<audio>` player on Step 3 and the `<video>` player + Download button on Step 5 can play saved `.wav` and `.mp4` files.

### 7. Binary Photo Upload with `FormData` & `multer` (`App.jsx` & `videoRoutes.js`)
```js
// Frontend (App.jsx)
const formData = new FormData();
formData.append("projectId", projectId);
formData.append("photo", selectedPhoto);

// Backend (videoRoutes.js)
router.post("/generate", upload.single("photo"), async (req, res) => { ... });
```
* **What it does:** `FormData` packs a real image file so it can travel over HTTP, and `multer` (`upload.single("photo")`) unpacks and saves it into `backend/storage/photos/`.
* **Why it matters:** Normal JSON (`JSON.stringify`) only handles text and cannot carry image files.

### 8. Background Video Job & 3-Second Polling Loop (`App.jsx` & `videoRoutes.js`)
```js
// Frontend (App.jsx)
pollTimerRef.current = setInterval(async () => {
  const statusRes = await fetch(`/api/video/status/${jobId}`);
  ...
}, 3000);
```
* **What it does:** Instead of waiting 60+ seconds on one request, `POST /api/video/generate` returns a `jobId` right away. React then asks `GET /api/video/status/:jobId` every 3 seconds until `status === "completed"`.
* **Why it matters:** Browsers time out if a single request takes too long, and polling lets you show live progress messages so the screen never looks frozen.
