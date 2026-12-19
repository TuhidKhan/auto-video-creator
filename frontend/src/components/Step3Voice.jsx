import { Mic, Check, RotateCcw, ArrowLeft, Volume2, Loader2, Settings } from "lucide-react";
import { Card, Button, Skeleton } from "./ui.jsx";
import { VOICE_ENGINES, findVoiceInfo } from "../voiceCatalog.js";

export default function Step3Voice({
  approvedScript,
  voiceEngine,
  voiceId,
  audioUrl,
  audioDuration,
  onAudioDurationChange,
  isGeneratingVoice,
  isApprovingVoice,
  onGenerateVoice,
  onApproveVoice,
  onOpenSettings,
  onBack,
}) {
  const activeVoice = findVoiceInfo(voiceEngine, voiceId);
  const engineLabel =
    VOICE_ENGINES.find((e) => e.id === voiceEngine)?.label || "Microsoft Edge TTS";
  const charCount = approvedScript.trim().length;

  return (
    <Card className="p-6 sm:p-8 lg:p-10">
      {/* Header */}
      <div className="mb-6 flex flex-wrap items-start justify-between gap-4">
        <div>
          <span className="text-xs font-semibold uppercase tracking-wider text-indigo-600">
            Step 3 of 5
          </span>
          <h2 className="mt-1.5 text-2xl sm:text-3xl font-semibold tracking-tight text-slate-900">
            Generate your voiceover
          </h2>
          <p className="mt-1.5 text-sm sm:text-base text-slate-500">
            Preview the generated audio and approve when it sounds right.
          </p>
        </div>

        <Button
          variant="ghost"
          size="sm"
          onClick={onBack}
          disabled={isGeneratingVoice || isApprovingVoice}
        >
          <ArrowLeft className="h-4 w-4" />
          Back to script
        </Button>
      </div>

      {/* Approved Script Reference Box */}
      <div className="mb-5 rounded-xl border border-slate-200/80 bg-slate-50/70 p-4">
        <span className="block text-xs font-semibold uppercase tracking-wider text-slate-400 mb-1">
          Approved Script
        </span>
        <p className="text-sm leading-relaxed text-slate-700 line-clamp-3">
          {approvedScript}
        </p>
      </div>

      {/* Active Voice Summary (configured in Settings) */}
      <div className="mb-7 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200/80 bg-white px-4 py-3">
        <div className="text-sm text-slate-700">
          <span className="font-medium text-slate-900">{activeVoice.name}</span>{" "}
          <span className="text-slate-400">({activeVoice.gender})</span> ·{" "}
          <span className="text-slate-500">{engineLabel}</span>
        </div>
        <Button
          variant="ghost"
          size="sm"
          onClick={onOpenSettings}
          disabled={isGeneratingVoice || isApprovingVoice}
        >
          <Settings className="h-3.5 w-3.5" />
          Change in Settings
        </Button>
      </div>

      {/* Voice Generation / Loading / Audio Preview */}
      {isGeneratingVoice && (
        <div
          role="status"
          aria-live="polite"
          className="rounded-xl border border-indigo-100 bg-indigo-50/50 p-6 space-y-3"
        >
          <div className="flex items-center gap-2.5 text-sm font-medium text-indigo-700">
            <Loader2 className="h-4 w-4 animate-spin" />
            <span>Synthesizing voiceover with {activeVoice.name}...</span>
          </div>
          <Skeleton className="h-10 w-full rounded-full" />
        </div>
      )}

      {!audioUrl && !isGeneratingVoice && (
        <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-slate-200 bg-slate-50/50 py-10 px-6 text-center">
          <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-indigo-50 text-indigo-600">
            <Mic className="h-5 w-5" />
          </div>
          <p className="text-sm font-medium text-slate-700">
            Ready to record your script
          </p>
          <p className="mt-1 mb-5 text-xs text-slate-500">
            Estimated length: {charCount} characters · Takes just a few seconds
          </p>
          <Button size="lg" onClick={onGenerateVoice}>
            <Mic className="h-4 w-4" />
            Generate Voiceover
          </Button>
        </div>
      )}

      {audioUrl && !isGeneratingVoice && (
        <div className="rounded-xl border border-slate-200 bg-slate-50/60 p-5">
          <div className="mb-3 flex items-center justify-between gap-2 text-sm font-medium text-slate-700">
            <span className="flex items-center gap-2">
              <Volume2 className="h-4 w-4 text-indigo-600" />
              <span>Voiceover preview</span>
            </span>
            {audioDuration > 0 && (
              <span className="rounded-full bg-indigo-50 px-2.5 py-0.5 text-xs font-medium text-indigo-700">
                Duration: {audioDuration.toFixed(1)}s
              </span>
            )}
          </div>
          <audio
            controls
            src={audioUrl}
            onLoadedMetadata={(e) => {
              const dur = e.currentTarget.duration;
              if (Number.isFinite(dur) && dur > 0) {
                onAudioDurationChange(dur);
              }
            }}
            className="w-full"
          />
        </div>
      )}

      {/* Footer Actions once audio exists */}
      {audioUrl && !isGeneratingVoice && (
        <div className="mt-8 flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-6">
          <Button
            variant="secondary"
            onClick={onGenerateVoice}
            disabled={isApprovingVoice}
          >
            <RotateCcw className="h-4 w-4" />
            Try Again
          </Button>

          <Button size="lg" onClick={onApproveVoice} disabled={isApprovingVoice}>
            <Check className="h-4 w-4" />
            {isApprovingVoice ? "Saving..." : "Approve Voice"}
          </Button>
        </div>
      )}
    </Card>
  );
}
