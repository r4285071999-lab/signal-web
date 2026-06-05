/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from "react";
import { ArrowLeft, ArrowRight, Shield, Info } from "lucide-react";
import { TaskType, BASE_RATES_INR } from "../types";
import { supabase } from "../lib/supabase";

const INDIAN_LANGUAGES = ["Hindi", "Bengali", "Marathi", "Telugu", "Tamil", "Gujarati", "Urdu", "Kannada", "Odia", "Malayalam", "Punjabi", "Assamese", "Maithili"];

interface ClientTaskWizardProps {
  clientId: string;
  isTrustedClient: boolean;
  onCancel: () => void;
  onSubmitSuccess: () => void;
}

export default function ClientTaskWizard({ clientId, isTrustedClient, onCancel, onSubmitSuccess }: ClientTaskWizardProps) {
  const [step, setStep] = useState<number>(1);
  const [selectedType, setSelectedType] = useState<TaskType>(TaskType.AI_QUALITY);

  // Step 1 fields
  const [formPrompt, setFormPrompt] = useState("");
  const [optionA, setOptionA] = useState("");
  const [optionB, setOptionB] = useState("");
  const [responseCorrectionInput, setResponseCorrectionInput] = useState("");
  const [improveInstruction, setImproveInstruction] = useState("");
  const [rankingOptions, setRankingOptions] = useState<string[]>(["", "", ""]);
  const [labelTextOption, setLabelTextOption] = useState("");
  const [commaLabels, setCommaLabels] = useState("Positive, Negative, Neutral");
  const [voiceRecordingScript, setVoiceRecordingScript] = useState("");
  const [voiceLanguage, setVoiceLanguage] = useState("Hindi");
  const [transcriptionRawText, setTranscriptionRawText] = useState("");
  const [ratingsAspectCount, setRatingsAspectCount] = useState("Naturalness, Speed, Accents");
  const [uxSenseDescription, setUxSenseDescription] = useState("");

  // FIX: separate upload state per task type that needs a file
  // so switching task types never carries over a stale URL
  const [uploadedVoiceUrl, setUploadedVoiceUrl] = useState<string | null>(null);      // VOICE_RECORDING, TRANSCRIPTION_CHECK, VOICE_RATING
  const [uploadedScreenshotUrl, setUploadedScreenshotUrl] = useState<string | null>(null); // UX_SENSE
  const [uploadingVoice, setUploadingVoice] = useState(false);
  const [uploadingScreenshot, setUploadingScreenshot] = useState(false);

  // Step 2 targeting
  const [panelSize, setPanelSize] = useState<number>(100);
  const [selectedGuild, setSelectedGuild] = useState<string>("ALL");
  const [selectedAges, setSelectedAges] = useState<string[]>(["21-25", "26-30"]);
  const [selectedRankTier, setSelectedRankTier] = useState<string>("VERIFIED ANALYST+");
  const [selectedLanguages, setSelectedLanguages] = useState<string[]>(["Hindi"]);

  // Computed cost
  const [baseCost, setBaseCost] = useState(0);
  const [surchargePerResponse, setSurchargePerResponse] = useState(0);
  const [totalCost, setTotalCost] = useState(0);

  // FIX: reset upload URLs when task type changes so stale files don't persist
  useEffect(() => {
    setUploadedVoiceUrl(null);
    setUploadedScreenshotUrl(null);
  }, [selectedType]);

  useEffect(() => {
    const rate = BASE_RATES_INR[selectedType] || 10;
    const base = panelSize * rate;
    let surcharge = 0;
    if (selectedRankTier === "VERIFIED ANALYST+") surcharge = 6;
    else if (selectedRankTier === "EXPERT+") surcharge = 12;
    setBaseCost(base);
    setSurchargePerResponse(surcharge);
    setTotalCost(base + panelSize * surcharge);
  }, [selectedType, panelSize, selectedRankTier]);

  const handleAgeToggle = (age: string) => {
    setSelectedAges(prev => prev.includes(age) ? prev.filter(a => a !== age) : [...prev, age]);
  };

  const handleLanguageToggle = (lang: string) => {
    setSelectedLanguages(prev => prev.includes(lang) ? prev.filter(l => l !== lang) : [...prev, lang]);
  };

  // FIX: generic upload helper — takes a setter and loading setter so
  // each file input manages its own state independently
  const handleFileUpload = async (
    file: File,
    pathPrefix: string,
    setUrl: (url: string | null) => void,
    setLoading: (v: boolean) => void
  ) => {
    setLoading(true);
    const path = `${pathPrefix}/${Date.now()}_${file.name}`;
    const { data, error } = await supabase.storage.from("task-files").upload(path, file);
    setLoading(false);
    if (error) {
      alert("Upload failed: " + error.message);
      setUrl(null);
      return;
    }
    setUrl(data.path);
  };

  const handleSubmitBatch = async () => {
    // FIX: build content_json with actual uploaded URLs, not mock strings
    let content: any = {};
    if (selectedType === TaskType.AI_QUALITY) {
      content = { prompt: formPrompt || "Standard sorting query prompt", optionA, optionB };
    } else if (selectedType === TaskType.RESPONSE_CORRECTION) {
      content = { ai_response: responseCorrectionInput, improve_instruction: improveInstruction };
    } else if (selectedType === TaskType.RESPONSE_RANKING) {
      content = { ranking_options: rankingOptions.filter(o => o !== "") };
    } else if (selectedType === TaskType.DATA_LABELING) {
      content = { text: labelTextOption, tags: commaLabels };
    } else if (selectedType === TaskType.VOICE_RECORDING) {
      content = { sentences: voiceRecordingScript, language: voiceLanguage, audio: uploadedVoiceUrl || "" };
    } else if (selectedType === TaskType.TRANSCRIPTION_CHECK) {
      // FIX: was "mock_uploaded_voice.mp3" — now real uploaded URL
      content = { audio: uploadedVoiceUrl || "", transcript: transcriptionRawText };
    } else if (selectedType === TaskType.VOICE_RATING) {
      // FIX: was "mock_speech_rating.wav" — now real uploaded URL
      content = { audio: uploadedVoiceUrl || "", dimensions: ratingsAspectCount };
    } else if (selectedType === TaskType.UX_SENSE) {
      // FIX: was completely missing the screenshot URL from content_json
      content = { screenshot: uploadedScreenshotUrl || "", description: uxSenseDescription || "UX review screenshot test" };
    } else {
      content = { description: uxSenseDescription || "UX review screenshot test" };
    }

    const newBatchId = `b-${Date.now().toString().slice(-6)}`;
    const { error } = await supabase.from("batches").insert({
      id: newBatchId,
      client_id: clientId,
      task_type: selectedType,
      content_json: content,
      panel_size: panelSize,
      filters_json: {
        guild: selectedGuild,
        age_bracket: selectedAges,
        rank_tier: selectedRankTier,
        languages: selectedLanguages
      },
      cost_inr: totalCost,
      status: "PENDING REVIEW",
      responses_collected: 0
    });

    if (error) {
      alert("Submit failed: " + error.message);
      return;
    }

    onSubmitSuccess();
  };

  // Reusable upload input component — keeps JSX DRY
  const FileUploadInput = ({
    label,
    accept,
    uploading,
    uploadedUrl,
    onFile,
  }: {
    label: string;
    accept: string;
    uploading: boolean;
    uploadedUrl: string | null;
    onFile: (file: File) => void;
  }) => (
    <div className="space-y-1">
      <label className="text-xs font-mono text-brand-text-muted">{label}</label>
      <input
        type="file"
        accept={accept}
        disabled={uploading}
        onChange={(e) => {
          const f = e.target.files?.[0];
          if (f) onFile(f);
        }}
        className="w-full bg-brand-bg-primary border border-brand-border rounded p-2 text-xs font-mono disabled:opacity-50 cursor-pointer"
      />
      {uploading && (
        <p className="text-[11px] text-brand-amber font-mono animate-pulse">⏳ Uploading...</p>
      )}
      {!uploading && uploadedUrl && (
        <p className="text-[11px] text-brand-green font-mono">✓ File uploaded successfully</p>
      )}
    </div>
  );

  return (
    <div className="bg-brand-bg-primary text-brand-text-primary p-4 sm:p-6 rounded-lg border border-brand-border">
      {/* Progress Bar Header */}
      <div className="border-b border-brand-border pb-4 mb-6">
        <div className="flex items-center justify-between text-xs font-mono text-brand-text-muted uppercase tracking-wider mb-2">
          <button onClick={onCancel} className="hover:text-brand-amber flex items-center gap-1 cursor-pointer">
            <ArrowLeft size={12} /> BACK TO LIST
          </button>
          <span>Step {step} of 3</span>
        </div>
        <div className="flex gap-2">
          <div className={`h-1.5 flex-1 rounded ${step >= 1 ? "bg-brand-amber" : "bg-brand-border"}`}></div>
          <div className={`h-1.5 flex-1 rounded ${step >= 2 ? "bg-brand-amber" : "bg-brand-border"}`}></div>
          <div className={`h-1.5 flex-1 rounded ${step >= 3 ? "bg-brand-amber" : "bg-brand-border"}`}></div>
        </div>
      </div>

      {/* ── STEP 1 ── */}
      {step === 1 && (
        <div className="space-y-6">
          <div>
            <h3 className="text-lg font-display text-brand-text-primary uppercase tracking-tight">
              STEP 1: Define your target task
            </h3>
            <p className="text-xs text-brand-text-muted font-mono mt-1">
              Select one of the 10 custom types and key in your dataset instructions.
            </p>
          </div>

          {/* Task type grid */}
          <div className="grid grid-cols-2 md:grid-cols-5 gap-3">
            {Object.values(TaskType).map((type) => {
              const price = BASE_RATES_INR[type] || 0;
              const isSelected = selectedType === type;
              return (
                <button
                  key={type}
                  onClick={() => setSelectedType(type)}
                  className={`p-3 rounded text-left border flex flex-col justify-between h-28 hover:bg-brand-bg-elevated cursor-pointer transition-all ${
                    isSelected
                      ? "border-brand-amber bg-brand-bg-elevated shadow-md shadow-brand-amber/5"
                      : "border-brand-border bg-brand-bg-surface"
                  }`}
                >
                  <span className="text-[10px] font-mono text-brand-text-muted">₹{price}/resp</span>
                  <p className="text-xs font-mono font-bold leading-tight mt-2 text-brand-text-primary block break-words">
                    {type}
                  </p>
                </button>
              );
            })}
          </div>

          {/* Dynamic fields */}
          <div className="bg-brand-bg-surface border border-brand-border p-4 rounded space-y-4">
            <h4 className="text-xs font-mono text-brand-amber uppercase tracking-wider flex items-center gap-1">
              <Info size={11} /> INPUT FIELDS FOR {selectedType.toUpperCase()}
            </h4>

            {/* AI Quality */}
            {selectedType === TaskType.AI_QUALITY && (
              <div className="space-y-3">
                <div className="space-y-1">
                  <label className="text-xs font-mono text-brand-text-muted">Task prompt given to LLM:</label>
                  <textarea
                    placeholder="e.g. Write a python script to parse logs that contains memory safety checks..."
                    value={formPrompt}
                    onChange={(e) => setFormPrompt(e.target.value)}
                    className="w-full bg-brand-bg-primary border border-brand-border rounded p-2 text-xs focus:border-brand-amber focus:outline-none"
                    rows={2}
                  />
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="space-y-1">
                    <label className="text-xs font-mono text-brand-text-muted">Candidate Response A:</label>
                    <textarea
                      placeholder="Paste response generated by model A..."
                      value={optionA}
                      onChange={(e) => setOptionA(e.target.value)}
                      className="w-full bg-brand-bg-primary border border-brand-border rounded p-2 text-xs focus:border-brand-amber focus:outline-none font-mono"
                      rows={4}
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-xs font-mono text-brand-text-muted">Candidate Response B:</label>
                    <textarea
                      placeholder="Paste response generated by model B..."
                      value={optionB}
                      onChange={(e) => setOptionB(e.target.value)}
                      className="w-full bg-brand-bg-primary border border-brand-border rounded p-2 text-xs focus:border-brand-amber focus:outline-none font-mono"
                      rows={4}
                    />
                  </div>
                </div>
              </div>
            )}

            {/* Response Correction */}
            {selectedType === TaskType.RESPONSE_CORRECTION && (
              <div className="space-y-3">
                <div className="space-y-1">
                  <label className="text-xs font-mono text-brand-text-muted">Raw AI outputs requiring fixes:</label>
                  <textarea
                    placeholder="Paste faulty text or logic statements here..."
                    value={responseCorrectionInput}
                    onChange={(e) => setResponseCorrectionInput(e.target.value)}
                    className="w-full bg-brand-bg-primary border border-brand-border rounded p-2 text-xs focus:border-brand-amber"
                    rows={4}
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-xs font-mono text-brand-text-muted">What should the annotator rewrite or focus on fixing?</label>
                  <input
                    type="text"
                    placeholder="e.g. Expand facts correctly, correct active grammar mistakes."
                    value={improveInstruction}
                    onChange={(e) => setImproveInstruction(e.target.value)}
                    className="w-full bg-brand-bg-primary border border-brand-border rounded p-2 text-xs focus:border-brand-amber"
                  />
                </div>
              </div>
            )}

            {/* Response Ranking */}
            {selectedType === TaskType.RESPONSE_RANKING && (
              <div className="space-y-3">
                <label className="text-xs font-mono text-brand-text-muted">Key in response options to rank (up to 3):</label>
                {rankingOptions.map((opt, i) => (
                  <div key={i} className="flex gap-2 items-center">
                    <span className="text-xs font-mono text-brand-text-muted">{i + 1}.</span>
                    <input
                      type="text"
                      placeholder={`Draft text output option ${i + 1}`}
                      value={opt}
                      onChange={(e) => {
                        const next = [...rankingOptions];
                        next[i] = e.target.value;
                        setRankingOptions(next);
                      }}
                      className="flex-1 bg-brand-bg-primary border border-brand-border rounded p-2 text-xs focus:border-brand-amber"
                    />
                  </div>
                ))}
              </div>
            )}

            {/* Data Labeling */}
            {selectedType === TaskType.DATA_LABELING && (
              <div className="space-y-3">
                <div className="space-y-1">
                  <label className="text-xs font-mono text-brand-text-muted">Content text to label or upload context:</label>
                  <textarea
                    placeholder="Paste context paragraph data here..."
                    value={labelTextOption}
                    onChange={(e) => setLabelTextOption(e.target.value)}
                    className="w-full bg-brand-bg-primary border border-brand-border rounded p-2 text-xs focus:border-brand-amber font-sans"
                    rows={4}
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-xs font-mono text-brand-text-muted">Classification label choices (comma separated):</label>
                  <input
                    type="text"
                    value={commaLabels}
                    onChange={(e) => setCommaLabels(e.target.value)}
                    className="w-full bg-brand-bg-primary border border-brand-border rounded p-2 text-xs focus:border-brand-amber font-mono"
                  />
                </div>
              </div>
            )}

            {/* Voice Recording */}
            {selectedType === TaskType.VOICE_RECORDING && (
              <div className="space-y-3">
                <div className="space-y-1">
                  <label className="text-xs font-mono text-brand-text-muted">Sentences list (to be spoken by annotators):</label>
                  <textarea
                    placeholder="Enter sentences (one per line)..."
                    value={voiceRecordingScript}
                    onChange={(e) => setVoiceRecordingScript(e.target.value)}
                    className="w-full bg-brand-bg-primary border border-brand-border rounded p-2 text-xs focus:border-brand-amber font-mono"
                    rows={4}
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-xs font-mono text-brand-text-muted">Target primary Indian regional idiom:</label>
                  <select
                    value={voiceLanguage}
                    onChange={(e) => setVoiceLanguage(e.target.value)}
                    className="w-full bg-brand-bg-primary border border-brand-border rounded p-2 text-xs focus:border-brand-amber"
                  >
                    {INDIAN_LANGUAGES.map(lang => (
                      <option key={lang} value={lang}>{lang}</option>
                    ))}
                  </select>
                </div>
                {/* Optional reference audio upload */}
                <FileUploadInput
                  label="Upload reference audio sample (optional, MP3/WAV):"
                  accept="audio/*"
                  uploading={uploadingVoice}
                  uploadedUrl={uploadedVoiceUrl}
                  onFile={(f) => handleFileUpload(f, "voice", setUploadedVoiceUrl, setUploadingVoice)}
                />
              </div>
            )}

            {/* Transcription Check */}
            {selectedType === TaskType.TRANSCRIPTION_CHECK && (
              <div className="space-y-3">
                {/* FIX: was a fake "mock_uploaded_voice.mp3" text line — now a real file input */}
                <FileUploadInput
                  label="Upload audio file (MP3, WAV, M4A):"
                  accept="audio/*"
                  uploading={uploadingVoice}
                  uploadedUrl={uploadedVoiceUrl}
                  onFile={(f) => handleFileUpload(f, "voice", setUploadedVoiceUrl, setUploadingVoice)}
                />
                <div className="space-y-1">
                  <label className="text-xs font-mono text-brand-text-muted">Input transcription script for manual editing verification:</label>
                  <textarea
                    placeholder="Draft transcription generated by your AI system here..."
                    value={transcriptionRawText}
                    onChange={(e) => setTranscriptionRawText(e.target.value)}
                    className="w-full bg-brand-bg-primary border border-brand-border rounded p-2 text-xs focus:border-brand-amber font-mono"
                    rows={4}
                  />
                </div>
              </div>
            )}

            {/* Voice Rating */}
            {selectedType === TaskType.VOICE_RATING && (
              <div className="space-y-3">
                {/* FIX: was a fake "mock_speech_rating.wav" text line — now a real file input */}
                <FileUploadInput
                  label="Upload audio clip for rating (MP3, WAV):"
                  accept="audio/*"
                  uploading={uploadingVoice}
                  uploadedUrl={uploadedVoiceUrl}
                  onFile={(f) => handleFileUpload(f, "voice", setUploadedVoiceUrl, setUploadingVoice)}
                />
                <div className="space-y-1">
                  <label className="text-xs font-mono text-brand-text-muted">Evaluation metrics keywords (comma separated):</label>
                  <input
                    type="text"
                    value={ratingsAspectCount}
                    onChange={(e) => setRatingsAspectCount(e.target.value)}
                    className="w-full bg-brand-bg-primary border border-brand-border rounded p-2 text-xs focus:border-brand-amber font-mono"
                  />
                </div>
                <span className="text-[11px] text-brand-text-muted italic block">
                  Annotators will check voice clips and rate from 1-5 across each specified metric dimension.
                </span>
              </div>
            )}

            {/* UX Sense */}
            {selectedType === TaskType.UX_SENSE && (
              <div className="space-y-3">
                {/* FIX 1: accept was "audio/*" — changed to "image/png,image/jpeg" */}
                {/* FIX 2: upload path was "voice" — changed to "ux" */}
                {/* FIX 3: uses uploadedScreenshotUrl — separate state from voice uploads */}
                <FileUploadInput
                  label="Upload screenshot (PNG or JPG):"
                  accept="image/png,image/jpeg"
                  uploading={uploadingScreenshot}
                  uploadedUrl={uploadedScreenshotUrl}
                  onFile={(f) => handleFileUpload(f, "ux", setUploadedScreenshotUrl, setUploadingScreenshot)}
                />
                <div className="space-y-1">
                  <label className="text-xs font-mono text-brand-text-muted">Feedback focus description:</label>
                  <input
                    type="text"
                    placeholder="e.g. Critique the button clarity and readability."
                    value={uxSenseDescription}
                    onChange={(e) => setUxSenseDescription(e.target.value)}
                    className="w-full bg-brand-bg-primary border border-brand-border rounded p-2 text-xs focus:border-brand-amber"
                  />
                </div>
              </div>
            )}

            {/* Preference (fallback) */}
            {![TaskType.AI_QUALITY, TaskType.RESPONSE_CORRECTION, TaskType.RESPONSE_RANKING, TaskType.DATA_LABELING, TaskType.VOICE_RECORDING, TaskType.TRANSCRIPTION_CHECK, TaskType.VOICE_RATING, TaskType.UX_SENSE].includes(selectedType) && (
              <div className="space-y-3">
                <p className="text-xs text-brand-text-muted">
                  Default binary preference editor configured. Standard textual A/B responses comparison fields will deploy gratis.
                </p>
                <div className="grid grid-cols-2 gap-4">
                  <input
                    type="text"
                    placeholder="Text option A"
                    className="bg-brand-bg-primary border border-brand-border rounded p-2 text-xs focus:border-brand-amber"
                  />
                  <input
                    type="text"
                    placeholder="Text option B"
                    className="bg-brand-bg-primary border border-brand-border rounded p-2 text-xs focus:border-brand-amber"
                  />
                </div>
              </div>
            )}

            {/* Content guidelines */}
            <div className="bg-brand-bg-primary p-3 rounded border border-brand-border/40 text-[11px] text-brand-text-muted space-y-1 leading-relaxed">
              <p className="font-semibold text-brand-text-primary">SIGNAL content guidelines rule check:</p>
              <p>✔ Avoid harvested political metrics. ✔ Ensure instructions contain no harassment queries or dangerous chemical code formulas. Keep samples readable for collegiate audits.</p>
            </div>
          </div>

          <div className="flex justify-end gap-2 pt-4">
            <button
              onClick={onCancel}
              className="px-4 py-2 bg-brand-bg-surface border border-brand-border hover:bg-brand-bg-elevated rounded font-mono text-xs font-medium cursor-pointer"
            >
              CANCEL
            </button>
            <button
              id="wizard-step1-next"
              onClick={() => setStep(2)}
              className="px-4 py-2 bg-brand-amber hover:bg-brand-amber/90 text-brand-bg-primary rounded font-mono text-xs font-bold flex items-center gap-1 cursor-pointer"
            >
              NEXT STEPS <ArrowRight size={13} />
            </button>
          </div>
        </div>
      )}

      {/* ── STEP 2 ── */}
      {step === 2 && (
        <div className="space-y-6">
          <div>
            <h3 className="text-lg font-display text-brand-text-primary uppercase tracking-tight">
              STEP 2: Target panel demographics & size
            </h3>
            <p className="text-xs text-brand-text-muted font-mono mt-1">
              Refine targeting parameters to calculate final cost indicators.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="space-y-4">
              <div className="bg-brand-bg-surface border border-brand-border p-4 rounded space-y-3">
                <label className="text-xs font-mono font-bold text-brand-text-primary block uppercase">
                  ✔ Target Panel Size (Minimum: 50)
                </label>
                <div className="flex items-center gap-4">
                  <input
                    type="range"
                    min={50}
                    max={5000}
                    step={10}
                    value={panelSize}
                    onChange={(e) => setPanelSize(Number(e.target.value))}
                    className="flex-1 accent-brand-amber"
                  />
                  <input
                    type="number"
                    min={50}
                    max={5000}
                    value={panelSize}
                    onChange={(e) => setPanelSize(Math.max(50, Number(e.target.value)))}
                    className="w-20 bg-brand-bg-primary border border-brand-border rounded p-1.5 text-center text-xs font-mono focus:border-brand-amber focus:ring-0"
                  />
                </div>
                <div className="flex gap-2">
                  {[100, 500, 1000, 5000].map((preset) => (
                    <button
                      key={preset}
                      onClick={() => setPanelSize(preset)}
                      className={`flex-1 py-1 px-2 text-[10px] font-mono border rounded cursor-pointer ${
                        panelSize === preset
                          ? "bg-brand-amber/15 border-brand-amber text-brand-amber font-semibold"
                          : "bg-brand-bg-primary border-brand-border text-brand-text-muted hover:text-brand-text-primary"
                      }`}
                    >
                      {preset}
                    </button>
                  ))}
                </div>
              </div>

              <div className="bg-brand-bg-surface border border-brand-border p-4 rounded space-y-4">
                <div className="space-y-1">
                  <label className="text-xs font-mono font-bold text-brand-text-primary uppercase block">
                    🎓 Academic/Corporate Guild:
                  </label>
                  <div className="grid grid-cols-3 gap-2">
                    {["ALL", "ACADEMY ONLY", "CORPORATE ONLY"].map((guild) => (
                      <button
                        key={guild}
                        onClick={() => setSelectedGuild(guild)}
                        className={`p-2 border rounded font-mono text-[10px] cursor-pointer transition-all ${
                          selectedGuild === guild
                            ? "bg-brand-amber/10 border-brand-amber text-brand-amber"
                            : "bg-brand-bg-primary border-brand-border text-brand-text-muted"
                        }`}
                      >
                        {guild}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-mono text-brand-text-muted block">
                    Age Bracket targets (Select multiple):
                  </label>
                  <div className="flex flex-wrap gap-2">
                    {["16-20", "21-25", "26-30", "31-40", "41+"].map((age) => {
                      const active = selectedAges.includes(age);
                      return (
                        <button
                          key={age}
                          onClick={() => handleAgeToggle(age)}
                          className={`py-1 px-2 text-[10px] font-mono border rounded cursor-pointer ${
                            active ? "bg-brand-teal/15 border-brand-teal text-brand-teal" : "border-brand-border text-brand-text-muted"
                          }`}
                        >
                          {age} {active && "✓"}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="space-y-1 pt-2">
                  <label className="text-xs font-mono text-brand-text-primary font-bold uppercase block">
                    🎖️ Rank Tier Filter:
                  </label>
                  <div className="grid grid-cols-3 gap-2">
                    {["ANY", "VERIFIED ANALYST+", "EXPERT+"].map((rank) => (
                      <button
                        key={rank}
                        onClick={() => setSelectedRankTier(rank)}
                        className={`p-2 border rounded font-mono text-[10px] cursor-pointer transition-all ${
                          selectedRankTier === rank
                            ? "bg-brand-purple/15 border-brand-purple text-brand-purple font-semibold"
                            : "bg-brand-bg-primary border-brand-border text-brand-text-muted"
                        }`}
                      >
                        {rank}
                      </button>
                    ))}
                  </div>
                </div>

                {selectedType === TaskType.VOICE_RECORDING && (
                  <div className="space-y-2 border-t border-brand-border/40 pt-3">
                    <label className="text-xs font-mono text-brand-teal font-semibold block uppercase">
                      🎙️ Idiom Dialects Targeted (multiselect):
                    </label>
                    <div className="grid grid-cols-3 gap-1.5">
                      {INDIAN_LANGUAGES.slice(0, 6).map((lang) => {
                        const active = selectedLanguages.includes(lang);
                        return (
                          <button
                            key={lang}
                            onClick={() => handleLanguageToggle(lang)}
                            className={`p-1.5 border rounded text-[10px] font-mono cursor-pointer transition-all ${
                              active ? "bg-brand-teal/10 border-brand-teal text-brand-teal" : "border-brand-border text-brand-text-muted"
                            }`}
                          >
                            {lang}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}
              </div>
            </div>

            {/* Live cost calculator */}
            <div className="space-y-4">
              <div className="bg-brand-bg-surface border border-brand-border p-5 rounded-lg flex flex-col justify-between h-full">
                <div className="space-y-4">
                  <h4 className="text-xs font-mono font-bold text-brand-text-muted uppercase tracking-wider border-b border-brand-border pb-2">
                    Live Cost Statement
                  </h4>
                  <div className="space-y-2 font-mono text-xs">
                    <div className="flex justify-between">
                      <span className="text-brand-text-muted">Target Panel Size:</span>
                      <span className="text-brand-text-primary font-medium">{panelSize} responses</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-brand-text-muted">Base Task Rate ({selectedType}):</span>
                      <span className="text-brand-text-primary font-medium">₹{BASE_RATES_INR[selectedType]} each</span>
                    </div>
                    <div className="flex justify-between border-b border-brand-border/40 pb-2">
                      <span className="text-brand-text-muted">Base Cost:</span>
                      <span className="text-brand-text-primary font-medium">₹{baseCost.toLocaleString()}</span>
                    </div>
                    {surchargePerResponse > 0 && (
                      <div className="flex justify-between text-brand-purple border-b border-brand-border/40 pb-2 bg-brand-purple/5 p-1 rounded">
                        <span>Rank Filter Upsell ({selectedRankTier}):</span>
                        <span>+ ₹{(surchargePerResponse * panelSize).toLocaleString()} <span className="text-[10px]">(₹{surchargePerResponse}/resp)</span></span>
                      </div>
                    )}
                    <div className="flex justify-between text-base font-bold text-brand-amber border-t border-brand-border/60 pt-3">
                      <span>ESTIMATED TOTAL:</span>
                      <span>₹{totalCost.toLocaleString()}</span>
                    </div>
                  </div>
                </div>
                <div className="space-y-3 pt-6 border-t border-brand-border/40 mt-6">
                  <div className="flex items-center gap-2 text-xs text-brand-text-muted font-mono bg-brand-bg-primary p-2.5 rounded border border-brand-border/50">
                    <span className="animate-pulse text-brand-green">●</span>
                    <span>Completion estimate: <strong className="text-brand-text-primary">~18 hours</strong> at current Indian network density.</span>
                  </div>
                </div>
              </div>
            </div>
          </div>

          <div className="flex justify-between pt-4">
            <button
              onClick={() => setStep(1)}
              className="px-4 py-2 bg-brand-bg-surface border border-brand-border hover:bg-brand-bg-elevated text-brand-text-primary rounded font-mono text-xs font-medium cursor-pointer"
            >
              BACK TO SPEC
            </button>
            <button
              id="wizard-step2-next"
              onClick={() => setStep(3)}
              className="px-4 py-2 bg-brand-amber hover:bg-brand-amber/90 text-brand-bg-primary rounded font-mono text-xs font-bold cursor-pointer"
            >
              PREVIEW & SUBMIT →
            </button>
          </div>
        </div>
      )}

      {/* ── STEP 3 ── */}
      {step === 3 && (
        <div className="space-y-6">
          <div>
            <h3 className="text-lg font-display text-brand-text-primary uppercase tracking-tight">
              STEP 3: Preview Layout before checkout
            </h3>
            <p className="text-xs text-brand-text-muted font-mono mt-1">
              Verify this is exactly what the annotators will render within their native mobile layout.
            </p>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            {/* Phone preview */}
            <div className="lg:col-span-7 bg-brand-bg-surface border border-brand-border rounded-xl p-4 space-y-4">
              <span className="text-[10px] font-mono bg-brand-bg-elevated border border-brand-border text-brand-text-primary px-2 py-1 rounded block w-max uppercase">
                ⚙️ MOBILE SIMULATION: ANNOTATOR CARD INTERFACE
              </span>
              <div className="border border-brand-border bg-brand-bg-primary rounded-lg overflow-hidden max-w-sm mx-auto shadow-xl">
                <div className="bg-[#111111] p-3 border-b border-brand-border flex items-center justify-between text-xs font-mono">
                  <span className="text-brand-amber font-bold">⬡ SGN WORKER</span>
                  <span className="text-brand-text-muted">Task ID: #tmp-1</span>
                </div>
                <div className="p-4 space-y-3">
                  <div className="flex justify-between items-center bg-[#151515] p-2 rounded border border-brand-border/40 text-[10px] font-mono">
                    <span className="text-brand-teal font-semibold">⚡ CATEGORY: {selectedType.toUpperCase()}</span>
                    <span className="text-brand-amber">REWARD: ⬡ 24 Tokens</span>
                  </div>
                  <div className="space-y-2">
                    <p className="text-xs font-bold text-brand-text-primary">TASK INSTRUCTIONS:</p>
                    <p className="text-xs text-brand-text-muted leading-relaxed bg-brand-bg-elevated p-2 rounded border border-brand-border/50 italic">
                      "Compare both model response segments properly. Identify syntax compliance, facts, and output complete human feedback notes..."
                    </p>
                  </div>
                  <div className="space-y-2 pt-2 border-t border-brand-border/20">
                    <span className="text-[10px] uppercase font-mono tracking-wider text-brand-text-muted block">Active Prompt Context:</span>
                    <div className="p-2 border border-brand-border bg-brand-bg-elevated/40 rounded text-[11px] font-sans">
                      {formPrompt || "How to handle multi-threaded mutex buffers in Rust?"}
                    </div>
                    <div className="space-y-1.5">
                      <div className="p-2 bg-[#22c55e]/5 rounded border border-[#22c55e]/20 text-[11px] text-brand-text-primary">
                        <span className="font-bold block text-[#22c55e] text-[9px] font-mono uppercase mb-0.5">Option A Output preview:</span>
                        {optionA ? optionA.slice(0, 150) + "..." : "Default candidate option A response preview lines compiled here..."}
                      </div>
                      <div className="p-2 bg-[#f5a623]/5 rounded border border-[#f5a623]/20 text-[11px] text-brand-text-primary">
                        <span className="font-bold block text-[#f5a623] text-[9px] font-mono uppercase mb-0.5">Option B Output preview:</span>
                        {optionB ? optionB.slice(0, 150) + "..." : "Default candidate option B response preview lines compiled here..."}
                      </div>
                    </div>
                  </div>
                  <button className="w-full bg-brand-amber/10 border border-brand-amber/40 hover:bg-brand-amber text-brand-amber hover:text-brand-bg-primary py-2 text-xs font-mono rounded mt-4 transition-all">
                    SUBMIT TO AUDIT PIPELINE
                  </button>
                </div>
              </div>
            </div>

            {/* Summary + submit */}
            <div className="lg:col-span-5 space-y-4">
              <div className="bg-brand-bg-surface border border-brand-border p-5 rounded-lg space-y-4">
                <h4 className="text-xs font-mono font-bold text-brand-text-primary uppercase tracking-wider pb-2 border-b border-brand-border">
                  Task Execution Spec
                </h4>
                <div className="space-y-3 font-mono text-xs">
                  <div>
                    <span className="text-brand-text-muted block text-[11px]">TASK SPEC TYPE:</span>
                    <span className="font-bold text-brand-text-primary text-sm">{selectedType}</span>
                  </div>
                  <div>
                    <span className="text-brand-text-muted block text-[11px]">PANEL DEMOGRAPHIC FILTERS:</span>
                    <span className="text-brand-teal font-medium text-xs">
                      Guild: {selectedGuild} / Target Ages: {selectedAges.join(", ") || "ANY"}
                    </span>
                  </div>
                  <div>
                    <span className="text-brand-text-muted block text-[11px]">ACCURACY RANK:</span>
                    <span className="text-brand-purple font-medium text-xs">{selectedRankTier} TIER CAP</span>
                  </div>
                  <div className="bg-brand-bg-primary p-3 rounded border border-brand-border/60">
                    <span className="text-brand-text-muted block text-[11px] uppercase">Amount Due (Manual INR):</span>
                    <span className="text-xl font-bold text-brand-amber">₹{totalCost.toLocaleString()}</span>
                    <span className="text-[10px] text-brand-text-muted block mt-1">Honeypot dynamic screening is running gratis in background.</span>
                  </div>

                  {/* Show upload status on step 3 as a reminder if file tasks */}
                  {[TaskType.TRANSCRIPTION_CHECK, TaskType.VOICE_RATING, TaskType.VOICE_RECORDING].includes(selectedType) && (
                    <div className={`p-2 rounded border text-[11px] font-mono ${uploadedVoiceUrl ? "bg-brand-green/5 border-brand-green/30 text-brand-green" : "bg-brand-amber/5 border-brand-amber/30 text-brand-amber"}`}>
                      {uploadedVoiceUrl ? "✓ Audio file attached" : "⚠ No audio file uploaded — go back to Step 1 to upload"}
                    </div>
                  )}
                  {selectedType === TaskType.UX_SENSE && (
                    <div className={`p-2 rounded border text-[11px] font-mono ${uploadedScreenshotUrl ? "bg-brand-green/5 border-brand-green/30 text-brand-green" : "bg-brand-amber/5 border-brand-amber/30 text-brand-amber"}`}>
                      {uploadedScreenshotUrl ? "✓ Screenshot attached" : "⚠ No screenshot uploaded — go back to Step 1 to upload"}
                    </div>
                  )}
                </div>

                {isTrustedClient ? (
                  <div className="bg-brand-green/5 border border-brand-green/20 p-3 rounded text-xs space-y-1">
                    <h5 className="font-bold text-brand-green flex items-center gap-1">✓ TRUSTED CLIENT ACCOUNT</h5>
                    <p className="text-[11px] text-brand-text-muted">
                      Your batch launches instantly to the active annotator pool as soon as your UPI screenshot upload is verified by the founder.
                    </p>
                  </div>
                ) : (
                  <div className="bg-brand-amber/5 border border-brand-amber/20 p-3 rounded text-xs space-y-1">
                    <h5 className="font-bold text-brand-amber flex items-center gap-1 uppercase">⚠ First Batch Review Caution-Note</h5>
                    <p className="text-[11px] text-brand-text-muted">
                      Your first task is verified manually by the SIGNAL founder before going live. Usually approved within 2 hours.
                    </p>
                  </div>
                )}

                <button
                  id="btn-wizard-submit"
                  onClick={handleSubmitBatch}
                  className="w-full bg-brand-amber hover:bg-brand-amber/90 text-brand-bg-primary font-mono text-xs font-bold py-3 rounded cursor-pointer uppercase tracking-tight flex items-center justify-center gap-1.5"
                >
                  <Shield size={14} /> SUBMIT BATCH FOR MODERATION
                </button>
              </div>
            </div>
          </div>

          <div className="flex justify-between pt-4 border-t border-brand-border/40">
            <button
              onClick={() => setStep(2)}
              className="px-4 py-2 bg-brand-bg-surface border border-brand-border hover:bg-brand-bg-elevated text-brand-text-primary rounded font-mono text-xs font-medium cursor-pointer"
            >
              BACK TO PANELING
            </button>
          </div>
        </div>
      )}
    </div>
  );
}