import { Sparkles, Clock, MessageSquare, ArrowRight, AlertTriangle } from "lucide-react";
import { Card, Button } from "./ui.jsx";

const EXAMPLE_TOPICS = [
  "iPhone 16 Pro camera after 2 weeks",
  "M4 MacBook Air honest review",
  "Top 3 budget AI earbuds in 2026",
  "Nothing Phone 3 first impressions",
];

const LENGTH_OPTIONS = [
  { value: "15s", label: "15s" },
  { value: "30s", label: "30s" },
  { value: "45s", label: "45s" },
  { value: "60s", label: "60s" },
  { value: "90s", label: "90s" },
];

const LONG_LENGTHS = new Set(["45s", "60s", "90s"]);

const TONE_OPTIONS = [
  { value: "Casual", label: "Casual", hint: "Friendly & relaxed" },
  { value: "Excited", label: "Excited", hint: "High-energy creator" },
  { value: "Serious", label: "Serious", hint: "Sharp & analytical" },
];

export default function Step1Topic({
  topic,
  setTopic,
  scriptLength,
  setScriptLength,
  scriptTone,
  setScriptTone,
  onGenerateScript,
  isLoading,
}) {
  function handleSubmit(e) {
    e.preventDefault();
    if (!topic.trim()) return;
    onGenerateScript();
  }

  return (
    <Card className="p-6 sm:p-8 lg:p-10">
      <div className="mb-8">
        <span className="text-xs font-semibold uppercase tracking-wider text-indigo-600">
          Step 1 of 5
        </span>
        <h2 className="mt-1.5 text-2xl sm:text-3xl font-semibold tracking-tight text-slate-900">
          What&apos;s your video about?
        </h2>
        <p className="mt-2 text-sm sm:text-base text-slate-500">
          Enter a tech product or idea and customize the pacing before we draft your script.
        </p>
      </div>

      <form onSubmit={handleSubmit} className="space-y-8">
        {/* Topic Input + Example Chips */}
        <div>
          <label
            htmlFor="video-topic"
            className="block text-sm font-medium text-slate-700 mb-2"
          >
            Video topic
          </label>
          <input
            id="video-topic"
            name="topic"
            type="text"
            value={topic}
            onChange={(e) => setTopic(e.target.value)}
            placeholder="e.g., Samsung Galaxy S25 Ultra camera test..."
            required
            disabled={isLoading}
            className="h-12 w-full rounded-xl border border-slate-200 bg-white px-4 text-base text-slate-900 placeholder:text-slate-400 focus:border-indigo-500 focus:outline-none focus:ring-4 focus:ring-indigo-500/10 disabled:opacity-60"
          />

          {/* Clickable Example Topic Chips */}
          <div className="mt-3.5">
            <span className="text-xs font-medium text-slate-400 block mb-2">
              Try an example:
            </span>
            <div className="flex flex-wrap gap-2">
              {EXAMPLE_TOPICS.map((item) => (
                <button
                  key={item}
                  type="button"
                  disabled={isLoading}
                  onClick={() => setTopic(item)}
                  className={`rounded-full border px-3.5 py-1.5 text-xs font-medium transition-colors cursor-pointer ${
                    topic === item
                      ? "border-indigo-200 bg-indigo-50 text-indigo-700"
                      : "border-slate-200 bg-slate-50/70 text-slate-600 hover:border-indigo-200 hover:bg-indigo-50/50 hover:text-indigo-700"
                  }`}
                >
                  {item}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Length & Tone Grid */}
        <div className="grid grid-cols-1 gap-6 sm:grid-cols-2">
          {/* Length Selector */}
          <fieldset disabled={isLoading}>
            <legend className="mb-2.5 flex items-center gap-1.5 text-sm font-medium text-slate-700">
              <Clock className="h-4 w-4 text-slate-400" />
              Length
            </legend>
            <div className="grid grid-cols-5 gap-2">
              {LENGTH_OPTIONS.map((opt) => {
                const active = scriptLength === opt.value;
                return (
                  <button
                    key={opt.value}
                    type="button"
                    onClick={() => setScriptLength(opt.value)}
                    aria-pressed={active}
                    className={`flex items-center justify-center rounded-xl border py-3 px-2 text-center transition-all cursor-pointer ${
                      active
                        ? "border-indigo-600 bg-indigo-50/70 text-indigo-700 ring-1 ring-indigo-600"
                        : "border-slate-200 bg-white text-slate-700 hover:border-slate-300 hover:bg-slate-50"
                    }`}
                  >
                    <span className="text-sm font-semibold">{opt.label}</span>
                  </button>
                );
              })}
            </div>
            {LONG_LENGTHS.has(scriptLength) && (
              <p
                role="status"
                className="mt-2.5 flex items-start gap-2 rounded-xl border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-800"
              >
                <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-600" />
                <span>Longer videos may take several minutes or fail on free video models.</span>
              </p>
            )}
          </fieldset>

          {/* Tone Selector */}
          <fieldset disabled={isLoading}>
            <legend className="mb-2.5 flex items-center gap-1.5 text-sm font-medium text-slate-700">
              <MessageSquare className="h-4 w-4 text-slate-400" />
              Tone
            </legend>
            <div className="grid grid-cols-3 gap-2.5">
              {TONE_OPTIONS.map((opt) => {
                const active = scriptTone === opt.value;
                return (
                  <button
                    key={opt.value}
                    type="button"
                    onClick={() => setScriptTone(opt.value)}
                    aria-pressed={active}
                    className={`flex flex-col items-center rounded-xl border p-3 text-center transition-all cursor-pointer ${
                      active
                        ? "border-indigo-600 bg-indigo-50/70 text-indigo-700 ring-1 ring-indigo-600"
                        : "border-slate-200 bg-white text-slate-700 hover:border-slate-300 hover:bg-slate-50"
                    }`}
                  >
                    <span className="text-sm font-semibold">{opt.label}</span>
                    <span className="mt-0.5 text-[11px] text-slate-500">{opt.hint}</span>
                  </button>
                );
              })}
            </div>
          </fieldset>
        </div>

        {/* Submit CTA */}
        <div className="flex items-center justify-end border-t border-slate-100 pt-6">
          <Button type="submit" size="lg" disabled={isLoading || !topic.trim()}>
            <Sparkles className="h-4 w-4" />
            {isLoading ? "Drafting Script..." : "Generate Script"}
            <ArrowRight className="h-4 w-4" />
          </Button>
        </div>
      </form>
    </Card>
  );
}
