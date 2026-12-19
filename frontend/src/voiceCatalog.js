// Catalog of Script Models, Voice Engines, and Voices with local preview URLs

export const SCRIPT_MODELS = [
  { id: "auto", label: "Auto", hint: "Groq first, Gemini fallback" },
  { id: "groq", label: "Groq", hint: "Fast cloud LLM" },
  { id: "gemini", label: "Gemini", hint: "Google Gemini" },
];

export const VOICE_ENGINES = [
  { id: "edge", label: "Microsoft Edge TTS", hint: "Free, no key" },
  { id: "gemini", label: "Gemini TTS", hint: "Uses Gemini key" },
  { id: "elevenlabs", label: "ElevenLabs", hint: "Uses ElevenLabs key" },
];

export const VOICES_BY_ENGINE = {
  edge: [
    { id: "en-US-AriaNeural", name: "Aria", gender: "Female", sampleUrl: "/samples/edge_en-US-AriaNeural.mp3" },
    { id: "en-US-JennyNeural", name: "Jenny", gender: "Female", sampleUrl: "/samples/edge_en-US-JennyNeural.mp3" },
    { id: "en-US-GuyNeural", name: "Guy", gender: "Male", sampleUrl: "/samples/edge_en-US-GuyNeural.mp3" },
    { id: "en-US-AndrewNeural", name: "Andrew", gender: "Male", sampleUrl: "/samples/edge_en-US-AndrewNeural.mp3" },
  ],
  gemini: [
    { id: "Kore", name: "Kore", gender: "Female", sampleUrl: "/samples/gemini_Kore.wav" },
    { id: "Aoede", name: "Aoede", gender: "Female", sampleUrl: "/samples/gemini_Aoede.wav" },
    { id: "Puck", name: "Puck", gender: "Male", sampleUrl: "/samples/gemini_Puck.wav" },
    { id: "Charon", name: "Charon", gender: "Male", sampleUrl: "/samples/gemini_Charon.wav" },
  ],
  elevenlabs: [
    { id: "EXAVITQu4vr4xnSDxMaL", name: "Sarah", gender: "Female", sampleUrl: "/samples/elevenlabs_EXAVITQu4vr4xnSDxMaL.mp3" },
    { id: "FGY2WhTYpPnrIDTdsKH5", name: "Laura", gender: "Female", sampleUrl: "/samples/elevenlabs_FGY2WhTYpPnrIDTdsKH5.mp3" },
    { id: "JBFqnCBsd6RMkjVDRZzb", name: "George", gender: "Male", sampleUrl: "/samples/elevenlabs_JBFqnCBsd6RMkjVDRZzb.mp3" },
    { id: "IKne3meq5aSn9XLyUdCD", name: "Charlie", gender: "Male", sampleUrl: "/samples/elevenlabs_IKne3meq5aSn9XLyUdCD.mp3" },
  ],
};

export function getDefaultVoiceId(engine) {
  return VOICES_BY_ENGINE[engine]?.[0]?.id || VOICES_BY_ENGINE.edge[0].id;
}

export function findVoiceInfo(engine, voiceId) {
  const list = VOICES_BY_ENGINE[engine] || VOICES_BY_ENGINE.edge;
  return list.find((v) => v.id === voiceId) || list[0];
}
