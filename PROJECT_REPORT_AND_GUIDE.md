# Auto Video Creator — Project Guide, Tools Document & Interview Notes

## 1. How to Run Your Project

Open **two terminals** inside `d:\Gen4 video creater`:

### Terminal 1 — Start the Backend Server (Port 5000)
```powershell
cd backend
npm run dev
```

### Terminal 2 — Start the React Website (Port 5173)
```powershell
cd frontend
npm run dev
```

Then open **http://localhost:5173** in your browser!

---

## 2. Tools Used & Why They Were Chosen (For Your Mentor Submission)

### A. Building the Website — **React (with Vite) + Node.js (Express)**
* **Why chosen:** React makes it simple and fast to build interactive step-by-step screens where the user stays in control (approving or retrying at every stage). Using Node.js + Express on the backend lets the entire project use **one single programming language (JavaScript)**, avoiding unnecessary complexity while keeping secret API keys safely hidden on the server.

### B. Writing the Script — **Groq API & Google Gemini API (Multi-LLM Fallback)**
* **Why chosen:** Both provide fast, free-tier access to modern Large Language Models (`openai/gpt-oss-120b` on Groq and `gemini-3.5-flash-lite` on Gemini). Our backend uses a **system prompt** tailored for a natural, human-sounding tech YouTuber (~50–75 spoken words) and strips out stage cues or markdown symbols so the voice AI reads clean dialogue. Having **Auto-Fallback** between Groq and Gemini prevents rate-limit interruptions during testing.

### C. Turning the Script into a Voice — **Google Gemini Natural TTS (with ElevenLabs Support)**
* **Why chosen:** Produces realistic, natural presenter voices (`gemini-3.8-flash-tts`) in ~3 seconds using the existing Gemini API key, while also supporting **ElevenLabs** (`eleven_multilingual_v2`) whenever an `ELEVENLABS_API_KEY` is added. Raw 24kHz PCM audio is wrapped into a standard `.wav` file on the backend and saved only after explicit user approval.

### D. Making the Photo Talk — **Hugging Face Pre-Trained Talking-Head GPU Models (with HeyGen Support)**
* **Why chosen:** Uses pre-trained audio-driven portrait animation models hosted on Hugging Face Spaces (`MoDA-fast-talking-head`, `LeapTalk`, and `EchoMimic`) via `@gradio/client`, with optional **HeyGen Cloud API** support. Because rendering video takes 30–120 seconds, the backend runs video creation as an **asynchronous background job** while React polls `/api/video/status/:jobId` every 3 seconds to show live progress so the UI never freezes or times out.

---

## 3. Future Work (Out of Scope for Phase 3 Project)
As noted in the project specification, good future extensions once the core system is running include:
1. Automatically uploading the finished `.mp4` video to YouTube via the YouTube Data API.
2. Supporting script translation and voice synthesis in multiple languages simultaneously.
3. Automatically mixing subtle background music or B-roll tech clips into the final video.

---

## 4. Key AI Full-Stack Concepts to Defend in Interviews

1. **Human-in-the-Loop (HITL) Architecture:** Users explicitly approve or retry intermediate AI outputs (script and audio) before running expensive GPU video rendering.
2. **Draft vs. Approved Server Persistence:** Draft outputs are kept separate from approved assets (`storage/scripts/`, `storage/audio/`, `storage/photos/`, `storage/videos/`) under a unique `projectId` so final videos strictly match user-approved inputs.
3. **Multi-Provider Failover:** Both LLM (`Groq -> Gemini`), TTS (`ElevenLabs -> Gemini TTS`), and Video (`HeyGen -> Hugging Face GPU chain`) layers use service abstraction with automatic fallback.
4. **Async Background Jobs & Polling:** Heavy AI video tasks return a `jobId` immediately (`POST /api/video/generate`) and report live step messages via `GET /api/video/status/:jobId`, preventing HTTP 504 browser timeouts.
5. **Cross-Modal Sanitization & Binary Media Handling:** Sanitizing LLM text for TTS, building a 44-byte RIFF/WAV header for raw PCM buffers, and streaming binary image uploads with `FormData` + `multer`.
