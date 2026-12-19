import { Check, Sparkles, FileText, Mic, Image, Video, Settings } from "lucide-react";

const STEPS = [
  { id: 1, label: "Topic", description: "Subject, length & tone", icon: Sparkles },
  { id: 2, label: "Script", description: "Edit & approve words", icon: FileText },
  { id: 3, label: "Voice", description: "Generate & approve audio", icon: Mic },
  { id: 4, label: "Photo", description: "Upload presenter face", icon: Image },
  { id: 5, label: "Video", description: "Render & download MP4", icon: Video },
];

export default function SidebarStepper({
  currentStep,
  maxUnlockedStep,
  onSelectStep,
  isBusy,
  settingsSummary,
  onOpenSettings,
}) {
  return (
    <aside className="w-full lg:w-72 lg:shrink-0">
      <div className="rounded-2xl border border-slate-200/80 bg-white p-5 sm:p-6 shadow-sm lg:sticky lg:top-8">
        {/* Brand Header */}
        <div className="mb-6 flex items-center gap-3 border-b border-slate-100 pb-5">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-600 text-white shadow-xs">
            <Video className="h-5 w-5" />
          </div>
          <div className="flex-1 min-w-0">
            <h1 className="text-base font-semibold tracking-tight text-slate-900">
              Auto Video
            </h1>
            <p className="text-xs text-slate-500">AI Studio Workspace</p>
          </div>
        </div>

        {/* Vertical Stepper on Desktop / Responsive Row on Mobile */}
        <nav aria-label="Creation steps">
          <ol className="flex items-center justify-between gap-2 lg:flex-col lg:items-stretch lg:gap-1.5">
            {STEPS.map((step, index) => {
              const isCurrent = currentStep === step.id;
              const isDone = step.id < currentStep;
              const canNavigate = step.id <= maxUnlockedStep && !isBusy;
              const Icon = step.icon;

              return (
                <li key={step.id} className="relative flex-1 lg:flex-none">
                  {index < STEPS.length - 1 && (
                    <span
                      aria-hidden="true"
                      className={`hidden lg:block absolute left-[27px] top-12 h-4 w-0.5 ${
                        isDone ? "bg-indigo-600" : "bg-slate-200"
                      }`}
                    />
                  )}

                  <button
                    type="button"
                    disabled={!canNavigate}
                    onClick={() => canNavigate && onSelectStep(step.id)}
                    aria-current={isCurrent ? "step" : undefined}
                    className={`group flex w-full flex-col items-center gap-1.5 rounded-xl p-2 text-left transition-all lg:flex-row lg:items-center lg:gap-3.5 lg:px-3 lg:py-2.5 ${
                      isCurrent
                        ? "bg-indigo-50/90 text-indigo-950 ring-1 ring-inset ring-indigo-200"
                        : isDone
                        ? "text-slate-700 hover:bg-slate-50"
                        : "text-slate-400"
                    } ${canNavigate ? "cursor-pointer" : "cursor-default"}`}
                  >
                    <span
                      className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-xs font-semibold transition-colors ${
                        isDone
                          ? "bg-indigo-600 text-white"
                          : isCurrent
                          ? "bg-indigo-600 text-white ring-4 ring-indigo-100"
                          : "bg-slate-100 text-slate-400 border border-slate-200"
                      }`}
                    >
                      {isDone ? (
                        <Check className="h-4 w-4 stroke-[2.5]" />
                      ) : (
                        <Icon className="h-4 w-4" />
                      )}
                    </span>

                    <span className="min-w-0 text-center lg:text-left">
                      <span
                        className={`block text-xs sm:text-sm font-medium ${
                          isCurrent
                            ? "text-indigo-700 font-semibold"
                            : isDone
                            ? "text-slate-800"
                            : "text-slate-400"
                        }`}
                      >
                        {step.label}
                      </span>
                      <span className="hidden lg:block truncate text-xs text-slate-400">
                        {step.description}
                      </span>
                    </span>
                  </button>
                </li>
              );
            })}
          </ol>
        </nav>

        {/* Small Settings Button */}
        <div className="mt-5 border-t border-slate-100 pt-4">
          <button
            type="button"
            disabled={isBusy}
            onClick={onOpenSettings}
            className="flex w-full items-center gap-3 rounded-xl border border-slate-200 bg-slate-50/70 px-3 py-2.5 text-left transition-colors hover:bg-slate-100 disabled:opacity-50 cursor-pointer"
          >
            <Settings className="h-4 w-4 shrink-0 text-slate-500" />
            <div className="min-w-0 flex-1">
              <div className="text-xs font-semibold text-slate-700">Settings</div>
              <div className="truncate text-[11px] text-slate-500">{settingsSummary}</div>
            </div>
          </button>
        </div>
      </div>
    </aside>
  );
}
