// ============================================================================
// services/llmService.js — TALKS TO GROQ & GOOGLE GEMINI TO WRITE SCRIPTS
// ============================================================================
// Why is this in its own "service" file?
// In clean backend architecture, "services" handle talking to external AI APIs,
// while "routes" handle talking to our React frontend.
//
// Key AI Full-Stack Features in this file:
// 1. Prompt Engineering: Instructs AI to sound like a natural tech YouTuber
//    and NEVER include stage directions like [Intro music] or **bold** symbols
//    (because ElevenLabs voice AI would try to read symbols out loud!).
// 2. Multi-LLM Fallback: Supports "groq", "gemini", or "auto" (uses Groq first
//    for speed, and automatically switches to Gemini if Groq hits a limit!).
// ============================================================================

const WORDS_BY_LENGTH = { "15s": 38, "30s": 75, "45s": 110, "60s": 150, "90s": 225 };

function buildSystemPrompt({ length = "30s", tone = "Casual" } = {}) {
  const words = WORDS_BY_LENGTH[length] || 75;
  const toneLabel = String(tone || "Casual").toLowerCase();

  return `You are an honest tech YouTuber recording a talking-head video.
Write a spoken video script of roughly ${words} words (about ${length} of speaking) in a ${toneLabel} tone.

STRICT RULES FOR VOICE RECORDING:
1. Sound completely natural and conversational—like a real human creator talking to a friend, NOT like a robot listing Wikipedia facts.
2. Output ONLY the exact spoken words the presenter will say out loud.
3. Do NOT include stage directions, camera cues, sound effects, labels, hashtags, emojis, or markdown (NO "[Intro]", NO "Host:", NO "**bold**", NO bullet points).
4. Start with a catchy hook and end with a quick, natural closing thought.`;
}

/**
 * Cleans up any accidental quotes, stage directions in brackets, or markdown
 * asterisks so our script is 100% clean before going to ElevenLabs TTS.
 */
function cleanScriptForVoice(rawText) {
  return rawText
    .replace(/<think>[\s\S]*?<\/think>/gi, "") // Strip any <think>...</think> reasoning blocks
    .replace(/\[.*?\]/g, "") // Remove anything inside [brackets] like [Smiling]
    .replace(/\(.*?\)/g, "") // Remove stage notes inside (parentheses) if any
    .replace(/\*\*/g, "") // Remove **bold** markdown
    .replace(/\*/g, "") // Remove *italic* markdown
    .replace(/^["']|["']$/g, "") // Remove wrapping quotation marks
    .replace(/^(Host|Speaker|Narrator|Script)\s*:\s*/gim, "") // Remove speaker labels
    .replace(/\s+/g, " ") // Collapse messy extra spaces
    .trim();
}

// ============================================================================
// 1. CALL GROQ API (Tries openai/gpt-oss-120b, fallback to qwen/qwen3.8-27b)
// ============================================================================
async function callGroq(topic, options) {
  const apiKey = process.env.GROQ_API_KEY?.trim();
  if (!apiKey) {
    throw new Error("GROQ_API_KEY is missing in backend/.env");
  }

  const modelsToTry = [
    "openai/gpt-oss-120b",
    "qwen/qwen3.8-27b",
    "openai/gpt-oss-20b",
  ];
  let lastError = null;

  for (const modelName of modelsToTry) {
    const response = await fetch("https://api.groq.com/openai/v1/chat/completions", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: modelName,
        messages: [
          { role: "system", content: buildSystemPrompt(options) },
          {
            role: "user",
            content: `Write a fresh, engaging tech review script about: "${topic}"`,
          },
        ],
        // Temperature 0.8 gives natural variety so clicking "Try Again" writes a different take!
        temperature: 0.8,
        max_tokens: 1024,
      }),
    });

    if (!response.ok) {
      const errorText = await response.text();
      lastError = new Error(`Groq (${modelName}) error (${response.status}): ${errorText}`);
      continue;
    }

    const data = await response.json();
    const rawScript = data?.choices?.[0]?.message?.content;

    if (rawScript && cleanScriptForVoice(rawScript)) {
      return {
        script: cleanScriptForVoice(rawScript),
        providerUsed: `Groq (${modelName})`,
      };
    }
  }

  throw lastError || new Error("Groq returned an empty script.");
}

// ============================================================================
// 2. CALL GOOGLE GEMINI API (Uses gemini-3.5-flash-lite, fallback to gemini-3.5-flash)
// ============================================================================
async function callGemini(topic, options) {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey) {
    throw new Error("GEMINI_API_KEY is missing in backend/.env");
  }

  const modelsToTry = ["gemini-3.5-flash-lite", "gemini-3.5-flash", "gemini-3.8-flash"];
  let lastError = null;

  for (const modelName of modelsToTry) {
    const url = `https://generativelanguage.googleapis.com/v1beta/models/${modelName}:generateContent`;

    const response = await fetch(url, {
      method: "POST",
      headers: {
        "x-goog-api-key": apiKey,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        systemInstruction: {
          parts: [{ text: buildSystemPrompt(options) }],
        },
        contents: [
          {
            role: "user",
            parts: [
              {
                text: `Write a fresh, engaging tech review script about: "${topic}"`,
              },
            ],
          },
        ],
        generationConfig: {
          temperature: 0.8,
          maxOutputTokens: 1024,
        },
      }),
    });

    if (!response.ok) {
      const errorText = await response.text();
      lastError = new Error(`Gemini (${modelName}) error (${response.status}): ${errorText}`);
      continue;
    }

    const data = await response.json();
    const rawScript = data?.candidates?.[0]?.content?.parts
      ?.map((part) => part.text || "")
      .join(" ");

    if (rawScript && rawScript.trim()) {
      return {
        script: cleanScriptForVoice(rawScript),
        providerUsed: `Google Gemini (${modelName})`,
      };
    }
  }

  throw lastError || new Error("Gemini returned an empty script.");
}

// ============================================================================
// 3. MAIN EXPORTED FUNCTION: Supports "auto", "groq", or "gemini"
// ============================================================================
export async function generateTechScript(topic, providerChoice = "auto", options = {}) {
  if (providerChoice === "groq") {
    return await callGroq(topic, options);
  }

  if (providerChoice === "gemini") {
    return await callGemini(topic, options);
  }

  // "auto" mode: Try Groq first, and if Groq fails or runs out of quota,
  // automatically fall back to Gemini so the user never sees a crash!
  try {
    return await callGroq(topic, options);
  } catch (groqError) {
    console.warn("⚠️ Groq failed in auto mode, falling back to Gemini:", groqError.message);
    const geminiResult = await callGemini(topic, options);
    return {
      script: geminiResult.script,
      providerUsed: `${geminiResult.providerUsed} (Auto-Fallback)`,
    };
  }
}
