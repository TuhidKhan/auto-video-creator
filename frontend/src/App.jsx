// ============================================================================
// App.jsx — Controller for the 5-step flow (Topic, Script, Voice, Photo, Video)
// Plus a small Settings modal for Script Model, Voice Engine, and Voice choices.
// ============================================================================

import { useState, useRef, useEffect } from "react";
import { AlertCircle, X } from "lucide-react";
import SidebarStepper from "./components/SidebarStepper.jsx";
import SettingsModal from "./components/SettingsModal.jsx";
import Step1Topic from "./components/Step1Topic.jsx";
import Step2Script from "./components/Step2Script.jsx";
import Step3Voice from "./components/Step3Voice.jsx";
import Step4Photo from "./components/Step4Photo.jsx";
import Step5Video from "./components/Step5Video.jsx";
import { SCRIPT_MODELS, VOICE_ENGINES, findVoiceInfo, getDefaultVoiceId } from "./voiceCatalog.js";
import Footer from "./components/Footer";

export default function App() {
  const [currentStep, setCurrentStep] = useState(1);
  const [maxUnlockedStep, setMaxUnlockedStep] = useState(1);
  const [projectId, setProjectId] = useState("");

  // Settings (kept in a small Settings modal)
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const [scriptModel, setScriptModel] = useState("auto"); // "auto" | "groq" | "gemini"
  const [voiceEngine, setVoiceEngine] = useState("edge"); // "edge" | "gemini" | "elevenlabs"
  const [voiceId, setVoiceId] = useState(getDefaultVoiceId("edge"));

  // Step 1-2: topic + script
  const [topic, setTopic] = useState("");
  const [scriptLength, setScriptLength] = useState("30s");
  const [scriptTone, setScriptTone] = useState("Casual");
  const [draftScript, setDraftScript] = useState("");
  const [approvedScript, setApprovedScript] = useState("");
  const [providerUsed, setProviderUsed] = useState("");
  const [isScriptLoading, setIsScriptLoading] = useState(false);
  const [isApprovingScript, setIsApprovingScript] = useState(false);

  // Step 3: voice
  const [audioUrl, setAudioUrl] = useState("");
  const [audioDuration, setAudioDuration] = useState(0);
  const [isGeneratingVoice, setIsGeneratingVoice] = useState(false);
  const [isApprovingVoice, setIsApprovingVoice] = useState(false);

  // Step 4-5: photo + video
  const [selectedPhoto, setSelectedPhoto] = useState(null);
  const [videoUrl, setVideoUrl] = useState("");
  const [videoStatusMessage, setVideoStatusMessage] = useState("");
  const [isGeneratingVideo, setIsGeneratingVideo] = useState(false);

  const [errorMessage, setErrorMessage] = useState("");
  const pollTimerRef = useRef(null);

  useEffect(() => {
    return () => {
      if (pollTimerRef.current) clearInterval(pollTimerRef.current);
    };
  }, []);

  function goToStep(step) {
    setErrorMessage("");
    setCurrentStep(step);
  }

  function unlock(step) {
    setMaxUnlockedStep((prev) => Math.max(prev, step));
  }

  // ---- Step 1 & 2: generate / try again (sends chosen "model")
  async function handleGenerateScript() {
    setErrorMessage("");
    setIsScriptLoading(true);
    setCurrentStep(2);
    try {
      const response = await fetch("/api/script/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          topic,
          model: scriptModel,
          length: scriptLength,
          tone: scriptTone,
        }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Failed to generate script.");

      setDraftScript(data.script);
      setProviderUsed(data.providerUsed);
      unlock(2);
    } catch (error) {
      setErrorMessage(error.message);
      if (!draftScript) setCurrentStep(1);
    } finally {
      setIsScriptLoading(false);
    }
  }

  // ---- Step 2: approve (saves script + chosen model on the server)
  async function handleApproveScript() {
    setErrorMessage("");
    setIsApprovingScript(true);
    try {
      const response = await fetch("/api/script/approve", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          projectId,
          topic,
          script: draftScript,
          providerUsed,
          model: scriptModel,
        }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Failed to save approved script.");

      setProjectId(data.projectId);
      setApprovedScript(data.approvedScript);

      setAudioUrl("");
      setAudioDuration(0);
      setVideoUrl("");
      setMaxUnlockedStep(3);
      setCurrentStep(3);
    } catch (error) {
      setErrorMessage(error.message);
    } finally {
      setIsApprovingScript(false);
    }
  }

  // ---- Step 3: generate / try again voice (sends chosen "engine" & "voiceId")
  async function handleGenerateVoice() {
    setErrorMessage("");
    setIsGeneratingVoice(true);
    setAudioDuration(0);
    setVideoUrl("");
    setMaxUnlockedStep(3);
    try {
      const response = await fetch("/api/voice/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          projectId,
          engine: voiceEngine,
          voiceId,
        }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Failed to generate voice recording.");
      setAudioUrl(data.audioUrl);
    } catch (error) {
      setErrorMessage(error.message);
    } finally {
      setIsGeneratingVoice(false);
    }
  }

  // ---- Step 3: approve voice, then move to the photo step
  async function handleApproveVoice() {
    setErrorMessage("");
    setIsApprovingVoice(true);
    try {
      const response = await fetch("/api/voice/approve", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ projectId }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Failed to approve voice recording.");

      setAudioUrl(data.approvedAudioUrl);
      unlock(4);
      setCurrentStep(4);
    } catch (error) {
      setErrorMessage(error.message);
    } finally {
      setIsApprovingVoice(false);
    }
  }

  // ---- Step 4 -> 5: upload photo and poll the background video job
  async function handleCreateVideo() {
    if (!selectedPhoto) return;

    setErrorMessage("");
    setVideoUrl("");
    setIsGeneratingVideo(true);
    setVideoStatusMessage("Uploading your photo to the server...");
    unlock(5);
    setCurrentStep(5);

    if (pollTimerRef.current) clearInterval(pollTimerRef.current);

    function stopPolling() {
      clearInterval(pollTimerRef.current);
      pollTimerRef.current = null;
    }

    try {
      const formData = new FormData();
      formData.append("projectId", projectId);
      formData.append("photo", selectedPhoto);
      if (audioDuration > 0) {
        formData.append("audioDuration", String(audioDuration));
      }

      const startRes = await fetch("/api/video/generate", { method: "POST", body: formData });
      const startData = await startRes.json();
      if (!startRes.ok) throw new Error(startData.error || "Could not start video generation.");

      const { jobId } = startData;

      pollTimerRef.current = setInterval(async () => {
        try {
          const statusRes = await fetch(`/api/video/status/${jobId}`);
          const statusData = await statusRes.json();
          if (!statusRes.ok) throw new Error(statusData.error || "Lost connection to the video job.");

          setVideoStatusMessage(`${statusData.stepMessage} (${statusData.elapsedSeconds}s)`);

          if (statusData.status === "completed") {
            stopPolling();
            setVideoUrl(statusData.videoUrl);
            setIsGeneratingVideo(false);
          } else if (statusData.status === "failed") {
            stopPolling();
            setErrorMessage(statusData.error || "Talking video generation failed. Please try again.");
            setIsGeneratingVideo(false);
          }
        } catch (pollErr) {
          stopPolling();
          setErrorMessage(pollErr.message);
          setIsGeneratingVideo(false);
        }
      }, 3000);
    } catch (error) {
      setErrorMessage(error.message);
      setIsGeneratingVideo(false);
    }
  }

  function handleResetAll() {
    if (pollTimerRef.current) {
      clearInterval(pollTimerRef.current);
      pollTimerRef.current = null;
    }
    setCurrentStep(1);
    setMaxUnlockedStep(1);
    setProjectId("");
    setTopic("");
    setDraftScript("");
    setApprovedScript("");
    setProviderUsed("");
    setAudioUrl("");
    setAudioDuration(0);
    setSelectedPhoto(null);
    setVideoUrl("");
    setVideoStatusMessage("");
    setIsGeneratingVideo(false);
    setErrorMessage("");
  }

  const isBusy =
    isScriptLoading || isApprovingScript || isGeneratingVoice || isApprovingVoice || isGeneratingVideo;

  const modelLabel = SCRIPT_MODELS.find((m) => m.id === scriptModel)?.label || "Auto";
  const engineShort = VOICE_ENGINES.find((e) => e.id === voiceEngine)?.label.replace("Microsoft ", "") || "Edge TTS";
  const activeVoice = findVoiceInfo(voiceEngine, voiceId);
  const settingsSummary = `${modelLabel} · ${activeVoice.name} (${engineShort})`;

  return (
    <div className="min-h-screen bg-slate-50">
      <div className="mx-auto flex max-w-6xl flex-col gap-6 px-4 py-6 sm:px-6 lg:flex-row lg:gap-8 lg:py-10">
        <SidebarStepper
          currentStep={currentStep}
          maxUnlockedStep={maxUnlockedStep}
          onSelectStep={goToStep}
          isBusy={isBusy}
          settingsSummary={settingsSummary}
          onOpenSettings={() => setIsSettingsOpen(true)}
        />

        <main className="min-w-0 flex-1">
          {errorMessage && (
            <div
              role="alert"
              className="mb-5 flex items-start gap-3 rounded-xl border border-red-200 bg-red-50 px-4 py-3.5 text-sm text-red-800"
            >
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
              <div className="flex-1">
                <p>{errorMessage}</p>
                <button
                  type="button"
                  onClick={() => setIsSettingsOpen(true)}
                  className="mt-1.5 text-xs font-semibold text-red-900 underline hover:no-underline cursor-pointer"
                >
                  Open Settings to pick another model or engine
                </button>
              </div>
              <button
                type="button"
                onClick={() => setErrorMessage("")}
                aria-label="Dismiss error"
                className="cursor-pointer text-red-500 hover:text-red-700"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          )}

          {currentStep === 1 && (
            <Step1Topic
              topic={topic}
              setTopic={setTopic}
              scriptLength={scriptLength}
              setScriptLength={setScriptLength}
              scriptTone={scriptTone}
              setScriptTone={setScriptTone}
              onGenerateScript={handleGenerateScript}
              isLoading={isScriptLoading}
            />
          )}

          {currentStep === 2 && (
            <Step2Script
              topic={topic}
              scriptLength={scriptLength}
              scriptTone={scriptTone}
              script={draftScript}
              setScript={setDraftScript}
              isLoading={isScriptLoading}
              isApproving={isApprovingScript}
              onTryAgain={handleGenerateScript}
              onApproveScript={handleApproveScript}
              onBack={() => goToStep(1)}
            />
          )}

          {currentStep === 3 && (
            <Step3Voice
              approvedScript={approvedScript}
              voiceEngine={voiceEngine}
              voiceId={voiceId}
              audioUrl={audioUrl}
              audioDuration={audioDuration}
              onAudioDurationChange={setAudioDuration}
              isGeneratingVoice={isGeneratingVoice}
              isApprovingVoice={isApprovingVoice}
              onGenerateVoice={handleGenerateVoice}
              onApproveVoice={handleApproveVoice}
              onOpenSettings={() => setIsSettingsOpen(true)}
              onBack={() => goToStep(2)}
            />
          )}

          {currentStep === 4 && (
            <Step4Photo
              selectedPhoto={selectedPhoto}
              onSelectPhoto={setSelectedPhoto}
              onGenerateVideo={handleCreateVideo}
              onBack={() => goToStep(3)}
              isGeneratingVideo={isGeneratingVideo}
            />
          )}

          {currentStep === 5 && (
            <Step5Video
              videoUrl={videoUrl}
              videoStatusMessage={videoStatusMessage}
              isGeneratingVideo={isGeneratingVideo}
              onRetryVideo={handleCreateVideo}
              onBackToPhoto={() => goToStep(4)}
              onResetAll={handleResetAll}
            />
          )}
        </main>
      </div>

      <SettingsModal
        isOpen={isSettingsOpen}
        onClose={() => setIsSettingsOpen(false)}
        scriptModel={scriptModel}
        setScriptModel={setScriptModel}
        voiceEngine={voiceEngine}
        setVoiceEngine={setVoiceEngine}
        voiceId={voiceId}
        setVoiceId={setVoiceId}
        
      />
      <Footer />
    </div>
  );
}
