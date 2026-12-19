import { Download, Loader2, ArrowLeft, Plus, RefreshCw, Sparkles } from "lucide-react";
import { Card, Button } from "./ui.jsx";

export default function Step5Video({
  videoUrl,
  videoStatusMessage,
  isGeneratingVideo,
  onRetryVideo,
  onBackToPhoto,
  onResetAll,
}) {
  return (
    <Card className="p-6 sm:p-8 lg:p-10">
      {/* Header */}
      <div className="mb-6 flex flex-wrap items-start justify-between gap-4">
        <div>
          <span className="text-xs font-semibold uppercase tracking-wider text-indigo-600">
            Step 5 of 5
          </span>
          <h2 className="mt-1.5 text-2xl sm:text-3xl font-semibold tracking-tight text-slate-900">
            {isGeneratingVideo
              ? "Rendering your talking video..."
              : videoUrl
              ? "Your video is ready!"
              : "Generate talking video"}
          </h2>
          <p className="mt-1.5 text-sm sm:text-base text-slate-500">
            {isGeneratingVideo
              ? "We’re animating your photo to match your approved voiceover. Keep this tab open."
              : videoUrl
              ? "Preview your finished talking-head video below or download the MP4."
              : "Click retry or adjust your presenter photo to render again."}
          </p>
        </div>

        {!isGeneratingVideo && (
          <Button variant="ghost" size="sm" onClick={onBackToPhoto}>
            <ArrowLeft className="h-4 w-4" />
            Back to photo
          </Button>
        )}
      </div>

      {/* State 1: Live Progress Messages While Generating */}
      {isGeneratingVideo && (
        <div
          role="status"
          aria-live="polite"
          className="flex flex-col items-center justify-center rounded-2xl border border-indigo-100 bg-indigo-50/40 px-6 py-16 text-center"
        >
          <div className="mb-5 flex h-14 w-14 items-center justify-center rounded-2xl bg-indigo-600 text-white shadow-sm">
            <Loader2 className="h-7 w-7 animate-spin" />
          </div>

          <p className="text-base font-semibold text-slate-900 max-w-md">
            {videoStatusMessage || "Starting AI lip-sync engine..."}
          </p>

          <p className="mt-2 text-xs text-slate-500">
            GPU video rendering typically takes 30 to 90 seconds
          </p>

          {/* Indeterminate sleek progress track */}
          <div className="mt-6 h-1.5 w-full max-w-xs overflow-hidden rounded-full bg-indigo-100">
            <div className="h-full w-1/2 rounded-full bg-indigo-600 motion-safe:animate-pulse" />
          </div>
        </div>
      )}

      {/* State 2: Clean Finished Video Player + Download CTA */}
      {!isGeneratingVideo && videoUrl && (
        <div>
          <div className="overflow-hidden rounded-2xl border border-slate-200 bg-slate-950 shadow-sm">
            <video
              controls
              src={videoUrl}
              className="mx-auto max-h-[460px] w-full object-contain"
            />
          </div>

          <div className="mt-8 flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-6">
            <Button variant="secondary" onClick={onResetAll}>
              <Plus className="h-4 w-4" />
              Create New Video
            </Button>

            <a
              href={videoUrl}
              download="auto-tech-video.mp4"
              className="inline-flex h-12 items-center justify-center gap-2 rounded-xl bg-indigo-600 px-6 text-base font-medium text-white shadow-xs transition-colors hover:bg-indigo-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-600"
            >
              <Download className="h-4 w-4" />
              Download Video
            </a>
          </div>
        </div>
      )}

      {/* State 3: Fallback if user navigated here or a render errored */}
      {!isGeneratingVideo && !videoUrl && (
        <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-slate-200 bg-slate-50/60 py-14 px-6 text-center">
          <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-indigo-50 text-indigo-600">
            <Sparkles className="h-5 w-5" />
          </div>
          <p className="text-sm font-medium text-slate-700">
            No video rendered yet
          </p>
          <p className="mt-1 mb-5 text-xs text-slate-500">
            Retry rendering with your current photo and approved voiceover.
          </p>
          <Button onClick={onRetryVideo}>
            <RefreshCw className="h-4 w-4" />
            Try Rendering Again
          </Button>
        </div>
      )}
    </Card>
  );
}
