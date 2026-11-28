"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { motion, AnimatePresence } from "framer-motion";
import {
  UploadCloud,
  Microscope,
  Trash2,
  RefreshCw,
  CheckCircle2,
  AlertCircle,
  Download,
  FileText,
  ZoomIn,
  Sparkles,
  ShieldAlert,
  ChevronRight,
  Clock,
  Activity,
} from "lucide-react";
import {
  hematologyApi,
  AnalysisResult,
  resolveMediaUrl,
} from "@/lib/api";
import { useToast } from "@/components/ToastProvider";
import { MicroscopyCanvas } from "@/components/MicroscopyCanvas";
import { VisualAnalytics } from "@/components/VisualAnalytics";
import { RiskDashboard } from "@/components/RiskDashboard";
import { AnimatedCounter } from "@/components/AnimatedCounter";
import { cn } from "@/lib/utils";

type WorkspaceState = "idle" | "analyzing" | "completed" | "error";

const ACCEPTED_TYPES = ["image/jpeg", "image/png", "image/webp", "image/bmp", "image/tiff"];
const MAX_FILE_MB = 25;

const ANALYSIS_STAGES = [
  "Uploading blood smear specimen",
  "Running YOLOv8 cell detection (RBC · WBC · Platelets)",
  "Extracting RBC morphology via EfficientNetB0",
  "Generating clinical summary & risk heuristics",
];

export default function BloodCellAnalysisPage() {
  const { toast } = useToast();
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const [state, setState] = useState<WorkspaceState>("idle");
  const [dragActive, setDragActive] = useState(false);
  const [file, setFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [imageDims, setImageDims] = useState<{ w: number; h: number } | null>(null);
  const [validationError, setValidationError] = useState<string | null>(null);
  const [results, setResults] = useState<AnalysisResult | null>(null);
  const [errorMsg, setErrorMsg] = useState("");
  const [stageIndex, setStageIndex] = useState(0);
  const [isGeneratingPdf, setIsGeneratingPdf] = useState(false);
  const [selectedDetectionIdx, setSelectedDetectionIdx] = useState<number | null>(null);
  const [detectionFilter, setDetectionFilter] = useState<"ALL" | "RBC" | "WBC" | "Platelets">("ALL");

  const [geminiOnline, setGeminiOnline] = useState<boolean | null>(null);

  useEffect(() => {
    hematologyApi
      .getGeminiHealth()
      .then((res) => setGeminiOnline(Boolean(res.test_generation)))
      .catch(() => setGeminiOnline(false));
  }, []);

  useEffect(() => {
    if (state !== "analyzing") return;
    const timer = window.setInterval(() => {
      setStageIndex((prev) => (prev < ANALYSIS_STAGES.length - 1 ? prev + 1 : prev));
    }, 1100);
    return () => window.clearInterval(timer);
  }, [state]);

  useEffect(() => {
    return () => {
      if (previewUrl) URL.revokeObjectURL(previewUrl);
    };
  }, [previewUrl]);

  const validateAndSelectFile = useCallback(
    (incoming: File) => {
      setValidationError(null);

      const isImageMime = incoming.type.startsWith("image/");
      const isSupportedExt = /\.(jpe?g|png|webp|bmp|tiff?)$/i.test(incoming.name);
      if (!isImageMime && !isSupportedExt) {
        const msg = "Unsupported file format. Please upload a JPEG, PNG, WEBP, or BMP blood smear image.";
        setValidationError(msg);
        toast({ title: "Invalid Image Format", description: msg, variant: "error" });
        return;
      }

      if (incoming.type && !ACCEPTED_TYPES.includes(incoming.type) && !isSupportedExt) {
        const msg = `Image format (${incoming.type}) is not supported.`;
        setValidationError(msg);
        toast({ title: "Unsupported Format", description: msg, variant: "error" });
        return;
      }

      if (incoming.size > MAX_FILE_MB * 1024 * 1024) {
        const msg = `Image size exceeds ${MAX_FILE_MB} MB limit.`;
        setValidationError(msg);
        toast({ title: "File Too Large", description: msg, variant: "error" });
        return;
      }

      if (previewUrl) URL.revokeObjectURL(previewUrl);
      const url = URL.createObjectURL(incoming);
      setFile(incoming);
      setPreviewUrl(url);
      setImageDims(null);
      setResults(null);
      setSelectedDetectionIdx(null);
      setState("idle");
      setErrorMsg("");

      // Probe image resolution
      const img = new Image();
      img.onload = () => setImageDims({ w: img.naturalWidth, h: img.naturalHeight });
      img.src = url;
    },
    [previewUrl, toast]
  );

  const handleClearFile = () => {
    if (previewUrl) URL.revokeObjectURL(previewUrl);
    setFile(null);
    setPreviewUrl(null);
    setImageDims(null);
    setValidationError(null);
    setResults(null);
    setSelectedDetectionIdx(null);
    setState("idle");
    setErrorMsg("");
    if (fileInputRef.current) fileInputRef.current.value = "";
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      validateAndSelectFile(e.dataTransfer.files[0]);
    }
  };

  const handleAnalyze = async () => {
    if (!file) return;
    setStageIndex(0);
    setState("analyzing");
    setErrorMsg("");
    setSelectedDetectionIdx(null);

    try {
      const data = await hematologyApi.analyzeSmear(file);
      setResults(data);
      setState("completed");
      if (data.sample_id) {
        sessionStorage.setItem("ai_hematologist_active_sample_id", String(data.sample_id));
      }
      toast({
        title: "Sample Analysis Complete",
        description: `Detected ${data.counts.total_cells} blood cells (${data.counts.rbc_count} RBC, ${data.counts.wbc_count} WBC, ${data.counts.platelet_count} Platelets).`,
        variant: "success",
      });
    } catch (err: unknown) {
      const detail =
        (err as { response?: { data?: { detail?: string } } })?.response?.data?.detail ||
        "Analysis failed. Verify that the FastAPI inference server is running.";
      setErrorMsg(detail);
      setState("error");
      toast({ title: "Analysis Failed", description: detail, variant: "error" });
    }
  };

  const handleDownloadPdf = async () => {
    if (!results) return;
    setIsGeneratingPdf(true);
    try {
      const res = await hematologyApi.generatePdf({
        counts: results.counts as unknown as Record<string, unknown>,
        statistics: results.statistics as unknown as Record<string, unknown>,
        morphology: (results.morphology as unknown as Record<string, unknown>) || null,
        gemini_report: results.gemini_report,
        annotated_image_url: results.annotated_image_url,
        disease_risks: (results.disease_risks as unknown as Record<string, number>) || null,
        overall_health_score: results.overall_health_score ?? null,
      });
      const url = resolveMediaUrl(res.pdf_url);
      if (url) {
        window.open(url, "_blank", "noopener,noreferrer");
        toast({ title: "PDF Report Ready", description: "Clinical report generated successfully.", variant: "success" });
      }
    } catch {
      toast({ title: "PDF Export Failed", description: "Could not generate backend PDF report.", variant: "error" });
    } finally {
      setIsGeneratingPdf(false);
    }
  };

  const filteredDetections = useMemo(() => {
    const list = results?.detections || [];
    if (detectionFilter === "ALL") return list;
    return list.filter((d) => d.class_name === detectionFilter);
  }, [results?.detections, detectionFilter]);

  const classCards = useMemo(() => {
    if (!results) return [];
    const confs = results.statistics?.class_confidences || {};
    return [
      {
        name: "Red Blood Cells (RBC)",
        short: "RBC",
        count: results.counts.rbc_count,
        pct: results.counts.rbc_percentage,
        conf: confs["RBC"],
        marker: "bg-[#DC3545]",
        border: "border-t-[#DC3545]",
        badge: "bg-[#DC3545]/15 text-[#F87171] border-[#DC3545]/30",
      },
      {
        name: "White Blood Cells (WBC)",
        short: "WBC",
        count: results.counts.wbc_count,
        pct: results.counts.wbc_percentage,
        conf: confs["WBC"],
        marker: "bg-blue-500",
        border: "border-t-blue-500",
        badge: "bg-blue-500/15 text-blue-300 border-blue-400/30",
      },
      {
        name: "Platelets (Thrombocytes)",
        short: "Platelets",
        count: results.counts.platelet_count,
        pct: results.counts.platelet_percentage,
        conf: confs["Platelets"],
        marker: "bg-amber-500",
        border: "border-t-amber-500",
        badge: "bg-amber-500/15 text-amber-300 border-amber-400/30",
      },
    ];
  }, [results]);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-white tracking-tight flex items-center gap-2.5">
            <Microscope className="w-7 h-7 text-[#DC3545]" />
            Blood Cell Analysis Workspace
          </h1>
          <p className="text-xs sm:text-sm text-slate-400 mt-1">
            Upload a microscopic peripheral blood smear image for automated YOLOv8 detection and RBC morphology profiling.
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <div
            className={cn(
              "px-3 py-1.5 rounded-full border text-xs font-medium inline-flex items-center gap-2",
              geminiOnline === null
                ? "bg-slate-800/60 border-slate-700 text-slate-300"
                : geminiOnline
                ? "bg-emerald-500/10 border-emerald-500/30 text-emerald-400"
                : "bg-amber-500/10 border-amber-500/30 text-amber-400"
            )}
          >
            <Sparkles className="w-3.5 h-3.5" />
            <span>
              {geminiOnline === null ? "Checking Gemini" : geminiOnline ? "Gemini Copilot Online" : "Local Fallback Report"}
            </span>
          </div>
        </div>
      </div>

      {/* Main Split Workspace */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        {/* LEFT: Specimen Stage (Upload / Microscopy) */}
        <div className="xl:col-span-7 space-y-4">
          {!previewUrl ? (
            <div
              onDragOver={(e) => {
                e.preventDefault();
                setDragActive(true);
              }}
              onDragLeave={() => setDragActive(false)}
              onDrop={handleDrop}
              className={cn(
                "relative rounded-2xl p-8 sm:p-12 border-2 border-dashed transition-all duration-200 flex flex-col items-center justify-center text-center min-h-[420px] overflow-hidden clinical-surface",
                dragActive
                  ? "border-[#DC3545] bg-[#DC3545]/10 shadow-[0_0_30px_rgba(220,53,69,0.25)]"
                  : "border-slate-700/80 hover:border-[#DC3545]/60"
              )}
            >
              {/* Subtle atmospheric microscopy backdrop */}
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src="/images/qa-analysis.webp"
                alt=""
                className="absolute inset-0 w-full h-full object-cover opacity-20 pointer-events-none"
              />
              <div className="relative z-10 flex flex-col items-center">
              <div className="w-16 h-16 rounded-2xl bg-[#080F1C] border border-slate-700 flex items-center justify-center mb-5 shadow-inner">
                <UploadCloud className={cn("w-8 h-8 transition-transform", dragActive ? "text-[#DC3545] scale-110" : "text-[#DC3545]")} />
              </div>

              <h2 className="text-lg sm:text-xl font-semibold text-white">
                Drag &amp; Drop Peripheral Blood Smear
              </h2>
              <p className="text-xs sm:text-sm text-slate-400 mt-1.5 max-w-md">
                Supports JPEG, PNG, WEBP, and BMP microscopy images up to {MAX_FILE_MB} MB.
              </p>

              <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="crimson-glow-btn px-5 py-2.5 rounded-xl text-sm font-semibold text-white inline-flex items-center gap-2 transition-all cursor-pointer"
                >
                  Browse Files
                </button>
              </div>

              {validationError && (
                <div className="mt-5 px-4 py-2.5 rounded-lg bg-[#DC3545]/12 border border-[#DC3545]/40 text-xs text-rose-200 flex items-center gap-2">
                  <AlertCircle className="w-4 h-4 text-[#DC3545] shrink-0" />
                  <span>{validationError}</span>
                </div>
              )}

              <input
                ref={fileInputRef}
                type="file"
                className="hidden"
                accept="image/jpeg,image/png,image/webp,image/bmp,image/tiff"
                onChange={(e) => {
                  if (e.target.files?.[0]) validateAndSelectFile(e.target.files[0]);
                }}
              />
              </div>
            </div>
          ) : state === "completed" && results ? (
            <div className="space-y-4">
              <MicroscopyCanvas
                originalUrl={resolveMediaUrl(results.original_image_url) || previewUrl}
                annotatedUrl={resolveMediaUrl(results.annotated_image_url)}
                detections={results.detections || []}
                sampleLabel={results.sample_name || file?.name || "Analyzed Sample"}
                selectedDetectionIndex={selectedDetectionIdx}
                onSelectDetection={setSelectedDetectionIdx}
                heightClass="h-[460px] sm:h-[520px]"
              />

              {/* Post-analysis action bar */}
              <div className="clinical-surface rounded-xl p-3.5 flex flex-wrap items-center justify-between gap-3">
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    className="px-3.5 py-2 rounded-lg bg-[#080F1C] border border-slate-700 text-xs font-medium text-slate-200 hover:border-slate-500 inline-flex items-center gap-1.5 transition-colors"
                  >
                    <RefreshCw className="w-3.5 h-3.5" />
                    Replace Sample
                  </button>
                  <button
                    type="button"
                    onClick={handleClearFile}
                    className="px-3.5 py-2 rounded-lg bg-[#080F1C] border border-slate-800 text-xs font-medium text-slate-400 hover:text-rose-300 hover:border-[#DC3545]/40 inline-flex items-center gap-1.5 transition-colors"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    Clear
                  </button>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  {results.sample_id && (
                    <Link
                      href={`/microscopy?id=${results.sample_id}`}
                      className="px-3.5 py-2 rounded-lg bg-[#162338] border border-slate-700 text-xs font-medium text-slate-200 hover:border-[#DC3545]/50 inline-flex items-center gap-1.5 transition-colors"
                    >
                      <ZoomIn className="w-3.5 h-3.5 text-[#DC3545]" />
                      Full Microscopy Viewer
                    </Link>
                  )}
                  {results.sample_id && (
                    <Link
                      href={`/reports?id=${results.sample_id}`}
                      className="px-3.5 py-2 rounded-lg bg-[#162338] border border-slate-700 text-xs font-medium text-slate-200 hover:border-emerald-500/40 inline-flex items-center gap-1.5 transition-colors"
                    >
                      <FileText className="w-3.5 h-3.5 text-emerald-400" />
                      Lab Report
                    </Link>
                  )}
                  <button
                    type="button"
                    onClick={handleDownloadPdf}
                    disabled={isGeneratingPdf}
                    className="crimson-glow-btn px-4 py-2 rounded-lg text-xs font-semibold text-white inline-flex items-center gap-1.5 disabled:opacity-50"
                  >
                    <Download className="w-3.5 h-3.5" />
                    {isGeneratingPdf ? "Generating PDF..." : "Export PDF"}
                  </button>
                </div>

                <input
                  ref={fileInputRef}
                  type="file"
                  className="hidden"
                  accept="image/jpeg,image/png,image/webp,image/bmp,image/tiff"
                  onChange={(e) => {
                    if (e.target.files?.[0]) validateAndSelectFile(e.target.files[0]);
                  }}
                />
              </div>
            </div>
          ) : (
            /* Pre-Analysis Specimen Preview */
            <div className="clinical-surface rounded-2xl overflow-hidden">
              <div className="px-4 py-3 bg-[#0B1424] border-b border-slate-800 flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2.5 min-w-0">
                  <span className="w-2 h-2 rounded-full bg-[#DC3545]" />
                  <span className="text-xs sm:text-sm font-medium text-white truncate">{file?.name}</span>
                  {imageDims && (
                    <span className="text-[11px] font-mono text-slate-400">
                      {imageDims.w}×{imageDims.h}
                    </span>
                  )}
                  {file && (
                    <span className="text-[11px] font-mono text-slate-500">
                      {(file.size / 1024).toFixed(0)} KB
                    </span>
                  )}
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    disabled={state === "analyzing"}
                    onClick={() => fileInputRef.current?.click()}
                    className="px-2.5 py-1 rounded-md bg-[#111C2D] border border-slate-700 text-xs text-slate-300 hover:text-white disabled:opacity-50 inline-flex items-center gap-1"
                  >
                    <RefreshCw className="w-3 h-3" /> Replace
                  </button>
                  <button
                    type="button"
                    disabled={state === "analyzing"}
                    onClick={handleClearFile}
                    className="px-2.5 py-1 rounded-md bg-[#111C2D] border border-slate-800 text-xs text-slate-400 hover:text-rose-300 disabled:opacity-50 inline-flex items-center gap-1"
                  >
                    <Trash2 className="w-3 h-3" /> Remove
                  </button>
                </div>

                <input
                  ref={fileInputRef}
                  type="file"
                  className="hidden"
                  accept="image/jpeg,image/png,image/webp,image/bmp,image/tiff"
                  onChange={(e) => {
                    if (e.target.files?.[0]) validateAndSelectFile(e.target.files[0]);
                  }}
                />
              </div>

              <div className="relative h-[400px] sm:h-[460px] bg-[#050A14] flex items-center justify-center p-4">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={previewUrl}
                  alt="Blood smear specimen preview"
                  className="max-w-full max-h-full object-contain rounded"
                />

                {state === "analyzing" && (
                  <div className="absolute inset-0 bg-[#080F1C]/80 backdrop-blur-xs flex flex-col items-center justify-center p-6">
                    <div className="w-full max-w-md space-y-4">
                      <div className="flex items-center justify-between text-xs font-semibold text-white">
                        <span className="flex items-center gap-2">
                          <Activity className="w-4 h-4 text-[#DC3545] animate-pulse" />
                          Running Hematology Pipeline...
                        </span>
                        <span className="font-mono text-[#F87171]">
                          Stage {stageIndex + 1}/{ANALYSIS_STAGES.length}
                        </span>
                      </div>
                      <div className="w-full h-2 bg-slate-800 rounded-full overflow-hidden">
                        <motion.div
                          className="h-full bg-gradient-to-r from-[#A91D32] to-[#DC3545]"
                          initial={{ width: "12%" }}
                          animate={{ width: `${((stageIndex + 1) / ANALYSIS_STAGES.length) * 92}%` }}
                          transition={{ duration: 0.5 }}
                        />
                      </div>
                      <p className="text-xs text-slate-300 font-mono text-center">
                        {ANALYSIS_STAGES[stageIndex]}
                      </p>
                    </div>
                  </div>
                )}
              </div>

              <div className="p-4 bg-[#0B1424] border-t border-slate-800 flex flex-col sm:flex-row items-center justify-between gap-3">
                <p className="text-xs text-slate-400">
                  Specimen ready for YOLOv8 cell detection and EfficientNetB0 RBC morphology analysis.
                </p>
                <button
                  type="button"
                  onClick={handleAnalyze}
                  disabled={state === "analyzing"}
                  className="crimson-glow-btn w-full sm:w-auto px-6 py-2.5 rounded-xl text-sm font-semibold text-white inline-flex items-center justify-center gap-2 disabled:opacity-50 cursor-pointer"
                >
                  <Microscope className="w-4 h-4" />
                  {state === "analyzing" ? "Analyzing Sample..." : "Analyze Sample"}
                </button>
              </div>
            </div>
          )}

          {/* Detection Explorer Table (when completed and detections exist) */}
          {state === "completed" && results?.detections && results.detections.length > 0 && (
            <div className="clinical-surface rounded-xl p-4 sm:p-5 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h3 className="text-sm font-semibold text-white">
                    Individual Cell Detections ({filteredDetections.length})
                  </h3>
                  <p className="text-[11px] text-slate-400">
                    Click any detection row to highlight it in Interactive Boxes mode
                  </p>
                </div>

                <div className="flex items-center gap-1 bg-[#080F1C] border border-slate-800 rounded-lg p-1 text-xs">
                  {(["ALL", "RBC", "WBC", "Platelets"] as const).map((tab) => (
                    <button
                      key={tab}
                      type="button"
                      onClick={() => setDetectionFilter(tab)}
                      className={cn(
                        "px-2.5 py-1 rounded-md font-medium transition-colors",
                        detectionFilter === tab ? "bg-[#DC3545] text-white" : "text-slate-400 hover:text-white"
                      )}
                    >
                      {tab}
                    </button>
                  ))}
                </div>
              </div>

              <div className="max-h-56 overflow-y-auto border border-slate-800/90 rounded-lg">
                <table className="w-full text-left text-xs">
                  <thead className="bg-[#0B1424] text-slate-400 sticky top-0 border-b border-slate-800">
                    <tr>
                      <th className="py-2 px-3 font-medium">#</th>
                      <th className="py-2 px-3 font-medium">Class</th>
                      <th className="py-2 px-3 font-medium">Confidence</th>
                      <th className="py-2 px-3 font-medium">Bounding Box [x1, y1, x2, y2]</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-800/60">
                    {filteredDetections.slice(0, 100).map((det, idx) => (
                      <tr
                        key={idx}
                        onClick={() => setSelectedDetectionIdx(idx)}
                        className={cn(
                          "cursor-pointer transition-colors",
                          selectedDetectionIdx === idx ? "bg-[#DC3545]/15" : "hover:bg-slate-800/40"
                        )}
                      >
                        <td className="py-2 px-3 font-mono text-slate-400">{idx + 1}</td>
                        <td className="py-2 px-3 font-semibold text-slate-200">{det.class_name}</td>
                        <td className="py-2 px-3 font-mono text-emerald-400">
                          {(det.confidence * 100).toFixed(1)}%
                        </td>
                        <td className="py-2 px-3 font-mono text-slate-400">
                          [{det.bbox.map((v) => Math.round(v)).join(", ")}]
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              {filteredDetections.length > 100 && (
                <p className="text-[11px] text-slate-500">
                  Showing first 100 of {filteredDetections.length} detections.
                </p>
              )}
            </div>
          )}
        </div>

        {/* RIGHT: Diagnostic Results & Telemetry */}
        <div className="xl:col-span-5 space-y-4">
          <AnimatePresence mode="wait">
            {state === "idle" && (
              <motion.div
                key="idle-guide"
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0 }}
                className="clinical-surface rounded-xl p-5 sm:p-6 space-y-4"
              >
                <h2 className="text-base sm:text-lg font-semibold text-white">Diagnostic Pipeline Overview</h2>
                <div className="space-y-3 text-xs sm:text-sm text-slate-300">
                  <div className="p-3 rounded-lg bg-[#0B1424] border border-slate-800/90 flex items-start gap-3">
                    <span className="w-6 h-6 rounded-md bg-[#DC3545]/15 text-[#F87171] font-mono text-xs font-bold flex items-center justify-center shrink-0">
                      01
                    </span>
                    <div>
                      <div className="font-semibold text-white">YOLOv8 Cell Localization</div>
                      <p className="text-xs text-slate-400 mt-0.5">
                        Detects Red Blood Cells (RBC), White Blood Cells (WBC), and Platelets with duplicate centroid filtering.
                      </p>
                    </div>
                  </div>
                  <div className="p-3 rounded-lg bg-[#0B1424] border border-slate-800/90 flex items-start gap-3">
                    <span className="w-6 h-6 rounded-md bg-indigo-500/15 text-indigo-300 font-mono text-xs font-bold flex items-center justify-center shrink-0">
                      02
                    </span>
                    <div>
                      <div className="font-semibold text-white">EfficientNetB0 RBC Morphology</div>
                      <p className="text-xs text-slate-400 mt-0.5">
                        Classifies cropped erythrocytes across 11 Chula RBC-12 morphology subtypes.
                      </p>
                    </div>
                  </div>
                  <div className="p-3 rounded-lg bg-[#0B1424] border border-slate-800/90 flex items-start gap-3">
                    <span className="w-6 h-6 rounded-md bg-emerald-500/15 text-emerald-300 font-mono text-xs font-bold flex items-center justify-center shrink-0">
                      03
                    </span>
                    <div>
                      <div className="font-semibold text-white">AI Summary &amp; Laboratory Report</div>
                      <p className="text-xs text-slate-400 mt-0.5">
                        Synthesizes structured hematological insights and persists the record to SQLite for PDF export.
                      </p>
                    </div>
                  </div>
                </div>
              </motion.div>
            )}

            {state === "analyzing" && (
              <motion.div
                key="analyzing-panel"
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0 }}
                className="clinical-surface rounded-xl p-5 sm:p-6 space-y-4"
              >
                <h2 className="text-base font-semibold text-white flex items-center gap-2">
                  <Clock className="w-4 h-4 text-[#DC3545] animate-spin" />
                  Processing Stages
                </h2>
                <div className="space-y-2.5">
                  {ANALYSIS_STAGES.map((label, idx) => {
                    const done = idx < stageIndex;
                    const active = idx === stageIndex;
                    return (
                      <div
                        key={label}
                        className={cn(
                          "p-3 rounded-lg border text-xs flex items-center gap-2.5 transition-colors",
                          done
                            ? "bg-emerald-500/10 border-emerald-500/30 text-emerald-300"
                            : active
                            ? "bg-[#DC3545]/12 border-[#DC3545]/40 text-white"
                            : "bg-[#0B1424] border-slate-800 text-slate-500"
                        )}
                      >
                        {done ? (
                          <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                        ) : (
                          <ChevronRight className={cn("w-4 h-4 shrink-0", active && "text-[#DC3545]")} />
                        )}
                        <span className="font-mono">{label}</span>
                      </div>
                    );
                  })}
                </div>
              </motion.div>
            )}

            {state === "error" && (
              <motion.div
                key="error-panel"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                className="rounded-xl border border-[#DC3545]/50 bg-[#DC3545]/10 p-5 space-y-3"
              >
                <div className="flex items-center gap-2 text-[#F87171] font-semibold text-sm">
                  <AlertCircle className="w-5 h-5" />
                  Analysis Failed
                </div>
                <p className="text-xs text-rose-200 leading-relaxed">{errorMsg}</p>
                <button
                  type="button"
                  onClick={handleAnalyze}
                  className="crimson-glow-btn px-4 py-2 rounded-lg text-xs font-semibold text-white"
                >
                  Retry Analysis
                </button>
              </motion.div>
            )}

            {state === "completed" && results && (
              <motion.div
                key="completed-panel"
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                className="space-y-4"
              >
                {/* Summary Header */}
                <div className="clinical-surface rounded-xl p-4 flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <div className="text-xs text-slate-400">
                      Sample {results.sample_id ? `SMR-${String(results.sample_id).padStart(4, "0")}` : "Completed"}
                    </div>
                    <div className="text-lg font-bold text-white tabular-nums">
                      {results.counts.total_cells} Total Detections
                    </div>
                  </div>
                  <div className="flex items-center gap-3 text-xs font-mono">
                    <div className="px-3 py-1.5 rounded-lg bg-[#080F1C] border border-slate-800 text-emerald-400">
                      Conf {(results.statistics.avg_confidence * 100).toFixed(1)}%
                    </div>
                    {results.inference_time_ms && (
                      <div className="px-3 py-1.5 rounded-lg bg-[#080F1C] border border-slate-800 text-slate-300">
                        {results.inference_time_ms} ms
                      </div>
                    )}
                  </div>
                </div>

                {/* Class-wise Result Cards */}
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  {classCards.map((c) => (
                    <div key={c.short} className={`clinical-surface rounded-xl p-4 border-t-2 ${c.border}`}>
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-semibold text-slate-300">{c.short}</span>
                        <span className={`px-2 py-0.5 rounded-full text-[10px] font-mono border ${c.badge}`}>
                          {c.pct}%
                        </span>
                      </div>
                      <div className="text-2xl font-bold text-white mt-2">
                        <AnimatedCounter value={c.count} />
                      </div>
                      <div className="text-[11px] text-slate-400 mt-1 font-mono">
                        {c.conf !== undefined ? `Avg conf ${(c.conf * 100).toFixed(1)}%` : "No detections"}
                      </div>
                    </div>
                  ))}
                </div>

                {/* Heuristic Disease Risk */}
                {results.disease_risks && results.overall_health_score !== null && results.overall_health_score !== undefined && (
                  <RiskDashboard
                    risks={results.disease_risks}
                    healthScore={results.overall_health_score}
                    reasoning={results.reasoning || undefined}
                  />
                )}

                {/* Gemini Report */}
                <div className="clinical-surface rounded-xl p-5 space-y-3">
                  <div className="flex items-center justify-between border-b border-slate-800/80 pb-3">
                    <h3 className="text-sm sm:text-base font-semibold text-white flex items-center gap-2">
                      <Sparkles className="w-4 h-4 text-[#DC3545]" />
                      AI Hematology Intelligence Report
                    </h3>
                  </div>
                  <div className="text-xs sm:text-sm text-slate-300 leading-relaxed whitespace-pre-wrap max-h-80 overflow-y-auto pr-1">
                    {results.gemini_report}
                  </div>
                </div>

                <div className="rounded-xl border border-amber-500/25 bg-[#111C2D] p-3.5 flex items-start gap-2.5 text-[11px] text-slate-300">
                  <ShieldAlert className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
                  <span>
                    Image-based AI detections are assistive estimates for research and educational use and are not
                    equivalent to a complete clinical blood test (CBC).
                  </span>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>

      {/* Full-Width Charts Section when completed */}
      {state === "completed" && results && (
        <VisualAnalytics
          risks={results.disease_risks}
          counts={results.counts}
          confidence={results.counts.confidence_score || results.statistics.avg_confidence}
          classConfidences={results.statistics.class_confidences}
          detections={results.detections || []}
          morphology={results.morphology}
        />
      )}
    </div>
  );
}
