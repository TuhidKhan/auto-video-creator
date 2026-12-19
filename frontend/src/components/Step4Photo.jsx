import { useEffect, useState } from "react";
import { UploadCloud, ArrowLeft, Sparkles, Image as ImageIcon, RefreshCw } from "lucide-react";
import { Card, Button } from "./ui.jsx";

export default function Step4Photo({
  selectedPhoto,
  onSelectPhoto,
  onGenerateVideo,
  onBack,
  isGeneratingVideo,
}) {
  const [previewUrl, setPreviewUrl] = useState("");
  const [isDragging, setIsDragging] = useState(false);

  useEffect(() => {
    if (!selectedPhoto) {
      setPreviewUrl("");
      return;
    }
    const url = URL.createObjectURL(selectedPhoto);
    setPreviewUrl(url);
    return () => URL.revokeObjectURL(url);
  }, [selectedPhoto]);

  function handleFileChange(e) {
    const file = e.target.files?.[0];
    if (file) onSelectPhoto(file);
  }

  function handleDrop(e) {
    e.preventDefault();
    setIsDragging(false);
    const file = e.dataTransfer.files?.[0];
    if (file && file.type.startsWith("image/")) {
      onSelectPhoto(file);
    }
  }

  function handleSubmit(e) {
    e.preventDefault();
    if (!selectedPhoto) return;
    onGenerateVideo();
  }

  return (
    <Card className="p-6 sm:p-8 lg:p-10">
      {/* Header */}
      <div className="mb-6 flex flex-wrap items-start justify-between gap-4">
        <div>
          <span className="text-xs font-semibold uppercase tracking-wider text-indigo-600">
            Step 4 of 5
          </span>
          <h2 className="mt-1.5 text-2xl sm:text-3xl font-semibold tracking-tight text-slate-900">
            Upload your presenter photo
          </h2>
          <p className="mt-1.5 text-sm sm:text-base text-slate-500">
            Use a clear, front-facing portrait with neutral lighting for the most natural lip-sync.
          </p>
        </div>

        <Button variant="ghost" size="sm" onClick={onBack} disabled={isGeneratingVideo}>
          <ArrowLeft className="h-4 w-4" />
          Back to voice
        </Button>
      </div>

      <form onSubmit={handleSubmit}>
        <input
          id="presenter-photo-input"
          type="file"
          accept="image/png, image/jpeg, image/webp"
          onChange={handleFileChange}
          className="sr-only"
          disabled={isGeneratingVideo}
        />

        {!previewUrl ? (
          <label
            htmlFor="presenter-photo-input"
            onDragOver={(e) => {
              e.preventDefault();
              setIsDragging(true);
            }}
            onDragLeave={() => setIsDragging(false)}
            onDrop={handleDrop}
            className={`flex flex-col items-center justify-center rounded-2xl border-2 border-dashed px-6 py-14 text-center transition-colors cursor-pointer ${
              isDragging
                ? "border-indigo-500 bg-indigo-50/70"
                : "border-slate-200 bg-slate-50/50 hover:border-indigo-300 hover:bg-indigo-50/30"
            }`}
          >
            <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-indigo-50 text-indigo-600">
              <UploadCloud className="h-6 w-6" />
            </div>
            <span className="text-sm font-semibold text-slate-800">
              Click to choose a photo or drag &amp; drop
            </span>
            <span className="mt-1.5 text-xs text-slate-500">
              JPG, PNG, or WebP up to 10 MB
            </span>
          </label>
        ) : (
          <div className="flex flex-col sm:flex-row items-center gap-6 rounded-2xl border border-slate-200 bg-slate-50/60 p-6">
            <img
              src={previewUrl}
              alt="Selected presenter preview"
              className="h-40 w-40 shrink-0 rounded-2xl object-cover border border-slate-200 shadow-xs bg-white"
            />
            <div className="flex-1 text-center sm:text-left">
              <div className="inline-flex items-center gap-1.5 rounded-full bg-indigo-50 px-3 py-1 text-xs font-medium text-indigo-700 mb-2">
                <ImageIcon className="h-3.5 w-3.5" />
                Presenter ready
              </div>
              <p className="text-sm font-medium text-slate-900 truncate max-w-xs">
                {selectedPhoto?.name}
              </p>
              <p className="mt-1 text-xs text-slate-500">
                Make sure the face is unobstructed and looking toward the camera.
              </p>
              <label
                htmlFor="presenter-photo-input"
                className="mt-4 inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-xs font-medium text-slate-700 shadow-2xs hover:bg-slate-50 cursor-pointer"
              >
                <RefreshCw className="h-3.5 w-3.5" />
                Choose different photo
              </label>
            </div>
          </div>
        )}

        {/* Footer CTA */}
        <div className="mt-8 flex items-center justify-end border-t border-slate-100 pt-6">
          <Button
            type="submit"
            size="lg"
            disabled={!selectedPhoto || isGeneratingVideo}
          >
            <Sparkles className="h-4 w-4" />
            Generate Talking Video
          </Button>
        </div>
      </form>
    </Card>
  );
}
