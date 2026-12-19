import { useEffect, useRef, useState } from "react";
import { X, Play, Square, Check } from "lucide-react";
import { SCRIPT_MODELS, VOICE_ENGINES, VOICES_BY_ENGINE, getDefaultVoiceId } from "../voiceCatalog.js";
import { Button } from "./ui.jsx";

export default function SettingsModal({
  isOpen,
  onClose,
  scriptModel,
  setScriptModel,
  voiceEngine,
  setVoiceEngine,
  voiceId,
  setVoiceId,
}) {
  const [playingId, setPlayingId] = useState("");
  const audioRef = useRef(null);

  useEffect(() => {
    if (!isOpen && audioRef.current) {
      audioRef.current.pause();
      audioRef.current = null;
      setPlayingId("");
    }
  }, [isOpen]);

  useEffect(() => {
    return () => {
      if (audioRef.current) audioRef.current.pause();
    };
  }, []);

  if (!isOpen) return null;

  function handleEngineChange(newEngine) {
    setVoiceEngine(newEngine);
    setVoiceId(getDefaultVoiceId(newEngine));
    if (audioRef.current) {
      audioRef.current.pause();
      setPlayingId("");
    }
  }

  // Plays pre-made sample from frontend/public/samples/ without calling any API
  function handlePreview(e, voice) {
    e.stopPropagation();
    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current = null;
    }

    if (playingId === voice.id) {
      setPlayingId("");
      return;
    }

    const audio = new Audio(voice.sampleUrl);
    audioRef.current = audio;
    setPlayingId(voice.id);
    audio.onended = () => setPlayingId("");
    audio.onerror = () => setPlayingId("");
    audio.play().catch(() => setPlayingId(""));
  }

  const voices = VOICES_BY_ENGINE[voiceEngine] || VOICES_BY_ENGINE.edge;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="settings-title"
      onClick={onClose}
    >
      <div
        className="max-h-[90vh] w-full max-w-xl overflow-y-auto rounded-2xl border border-slate-200 bg-white p-6 shadow-xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mb-5 flex items-center justify-between border-b border-slate-100 pb-4">
          <div>
            <h2 id="settings-title" className="text-lg font-semibold text-slate-900">
              AI Settings
            </h2>
            <p className="text-xs text-slate-500">
              Choose your script model, voice engine, and presenter voice
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close settings"
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700 cursor-pointer"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="space-y-6">
          {/* 1. Script Model */}
          <fieldset>
            <legend className="mb-2.5 text-sm font-medium text-slate-700">
              Script model
            </legend>
            <div className="grid grid-cols-3 gap-2.5">
              {SCRIPT_MODELS.map((m) => {
                const active = scriptModel === m.id;
                return (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => setScriptModel(m.id)}
                    className={`flex flex-col items-start rounded-xl border p-3 text-left transition-all cursor-pointer ${
                      active
                        ? "border-indigo-600 bg-indigo-50/70 ring-1 ring-indigo-600"
                        : "border-slate-200 bg-white hover:border-slate-300"
                    }`}
                  >
                    <span className={`text-sm font-semibold ${active ? "text-indigo-700" : "text-slate-900"}`}>
                      {m.label}
                    </span>
                    <span className="mt-0.5 text-[11px] text-slate-500">{m.hint}</span>
                  </button>
                );
              })}
            </div>
          </fieldset>

          {/* 2. Voice Engine */}
          <fieldset>
            <legend className="mb-2.5 text-sm font-medium text-slate-700">
              Voice engine
            </legend>
            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
              {VOICE_ENGINES.map((eng) => {
                const active = voiceEngine === eng.id;
                return (
                  <button
                    key={eng.id}
                    type="button"
                    onClick={() => handleEngineChange(eng.id)}
                    className={`flex flex-col items-start rounded-xl border p-3 text-left transition-all cursor-pointer ${
                      active
                        ? "border-indigo-600 bg-indigo-50/70 ring-1 ring-indigo-600"
                        : "border-slate-200 bg-white hover:border-slate-300"
                    }`}
                  >
                    <span className={`text-sm font-semibold ${active ? "text-indigo-700" : "text-slate-900"}`}>
                      {eng.label}
                    </span>
                    <span className="mt-0.5 text-[11px] text-slate-500">{eng.hint}</span>
                  </button>
                );
              })}
            </div>
          </fieldset>

          {/* 3. Voice Cards (4 per engine: 2 Female, 2 Male) */}
          <fieldset>
            <legend className="mb-2.5 text-sm font-medium text-slate-700">
              Voice
            </legend>
            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
              {voices.map((v) => {
                const active = voiceId === v.id;
                const isPlaying = playingId === v.id;
                return (
                  <div
                    key={v.id}
                    role="button"
                    tabIndex={0}
                    onClick={() => setVoiceId(v.id)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter" || e.key === " ") {
                        e.preventDefault();
                        setVoiceId(v.id);
                      }
                    }}
                    className={`flex items-center justify-between gap-2 rounded-xl border p-3 transition-all cursor-pointer ${
                      active
                        ? "border-indigo-600 bg-indigo-50/70 ring-1 ring-indigo-600"
                        : "border-slate-200 bg-white hover:border-slate-300"
                    }`}
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <span
                        className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full border ${
                          active
                            ? "border-indigo-600 bg-indigo-600 text-white"
                            : "border-slate-300 bg-white"
                        }`}
                      >
                        {active && <Check className="h-3 w-3 stroke-[3]" />}
                      </span>
                      <div className="min-w-0">
                        <div className={`text-sm font-semibold truncate ${active ? "text-indigo-700" : "text-slate-900"}`}>
                          {v.name}
                        </div>
                        <div className="text-xs text-slate-500">{v.gender}</div>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={(e) => handlePreview(e, v)}
                      aria-label={`${isPlaying ? "Stop" : "Preview"} ${v.name}`}
                      className="inline-flex h-8 shrink-0 items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 text-xs font-medium text-slate-700 hover:bg-slate-50 cursor-pointer"
                    >
                      {isPlaying ? <Square className="h-3 w-3 fill-current" /> : <Play className="h-3 w-3 fill-current" />}
                      {isPlaying ? "Stop" : "Preview"}
                    </button>
                  </div>
                );
              })}
            </div>
          </fieldset>
        </div>

        <div className="mt-6 flex justify-end border-t border-slate-100 pt-4">
          <Button onClick={onClose}>Done</Button>
        </div>
      </div>
    </div>
  );
}
