import { Check, RotateCcw, ArrowLeft, Sparkles } from "lucide-react";
import { Card, Button, Textarea, Badge, Skeleton } from "./ui.jsx";

export default function Step2Script({
  topic,
  scriptLength,
  scriptTone,
  script,
  setScript,
  isLoading,
  isApproving,
  onTryAgain,
  onApproveScript,
  onBack,
}) {
  const wordCount = script.trim() ? script.trim().split(/\s+/).length : 0;

  return (
    <Card className="p-6 sm:p-8 lg:p-10">
      {/* Header */}
      <div className="mb-6 flex flex-wrap items-start justify-between gap-4">
        <div>
          <span className="text-xs font-semibold uppercase tracking-wider text-indigo-600">
            Step 2 of 5
          </span>
          <h2 className="mt-1.5 text-2xl sm:text-3xl font-semibold tracking-tight text-slate-900">
            Review &amp; polish your script
          </h2>
          <p className="mt-1.5 text-sm sm:text-base text-slate-500">
            Feel free to edit any word below before turning it into speech.
          </p>
        </div>

        <Button variant="ghost" size="sm" onClick={onBack} disabled={isLoading || isApproving}>
          <ArrowLeft className="h-4 w-4" />
          Edit topic
        </Button>
      </div>

      {/* Metadata Badges */}
      <div className="mb-5 flex flex-wrap items-center gap-2">
        <Badge>{topic}</Badge>
        <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-medium text-slate-600">
          {scriptLength} · {scriptTone}
        </span>
        {!isLoading && wordCount > 0 && (
          <span className="ml-auto text-xs font-medium text-slate-400">
            {wordCount} words
          </span>
        )}
      </div>

      {/* Polite screen reader announcement kept outside skeleton region */}
      <p className="sr-only" role="status" aria-live="polite">
        {isLoading ? "Generating your video script, please wait..." : ""}
      </p>

      {/* Skeleton Loader while script loads vs Editable Textarea */}
      {isLoading ? (
        <div
          aria-busy="true"
          inert=""
          className="rounded-xl border border-slate-200 bg-slate-50/60 p-6 space-y-3.5"
        >
          <div className="flex items-center gap-2 text-xs font-medium text-indigo-600 mb-4">
            <Sparkles className="h-4 w-4 motion-safe:animate-spin" />
            <span>Writing a {scriptTone.toLowerCase()} {scriptLength} script...</span>
          </div>
          <Skeleton className="h-4 w-11/12" />
          <Skeleton className="h-4 w-full" />
          <Skeleton className="h-4 w-10/12" />
          <Skeleton className="h-4 w-9/12" />
          <Skeleton className="h-4 w-7/12" />
        </div>
      ) : (
        <div>
          <label htmlFor="script-editor" className="sr-only">
            Video Script
          </label>
          <Textarea
            id="script-editor"
            rows={7}
            value={script}
            onChange={(e) => setScript(e.target.value)}
            placeholder="Your generated script will appear here..."
            disabled={isApproving}
          />
        </div>
      )}

      {/* Actions */}
      <div className="mt-8 flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-6">
        <Button
          variant="secondary"
          onClick={onTryAgain}
          disabled={isLoading || isApproving}
        >
          <RotateCcw className="h-4 w-4" />
          Try Again
        </Button>

        <Button
          size="lg"
          onClick={onApproveScript}
          disabled={isLoading || isApproving || !script.trim()}
        >
          <Check className="h-4 w-4" />
          {isApproving ? "Saving..." : "Approve Script"}
        </Button>
      </div>
    </Card>
  );
}
