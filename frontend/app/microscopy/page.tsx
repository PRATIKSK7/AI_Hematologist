"use client";

import React, { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { ZoomIn, Microscope, ArrowRight, FileText, Layers } from "lucide-react";
import { hematologyApi, HistoryRecord, resolveMediaUrl } from "@/lib/api";
import { MicroscopyCanvas } from "@/components/MicroscopyCanvas";
import { cn } from "@/lib/utils";

function MicroscopyPageContent() {
  const searchParams = useSearchParams();
  const requestedId = searchParams.get("id");

  const [samples, setSamples] = useState<HistoryRecord[]>([]);
  const [activeSample, setActiveSample] = useState<HistoryRecord | null>(null);
  const [selectedDetectionIdx, setSelectedDetectionIdx] = useState<number | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    const load = async () => {
      try {
        const res = await hematologyApi.getHistory({ limit: 50 });
        if (!active) return;
        setSamples(res.items);

        const storedId =
          typeof window !== "undefined" ? sessionStorage.getItem("ai_hematologist_active_sample_id") : null;
        const targetId = requestedId ? Number(requestedId) : storedId ? Number(storedId) : null;

        const matched = targetId ? res.items.find((item) => item.id === targetId) : undefined;
        setActiveSample(matched || res.items[0] || null);
      } finally {
        if (active) setLoading(false);
      }
    };
    load();
    return () => {
      active = false;
    };
  }, [requestedId]);

  const handleSelectSample = (id: number) => {
    const found = samples.find((s) => s.id === id) || null;
    setActiveSample(found);
    setSelectedDetectionIdx(null);
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-white tracking-tight flex items-center gap-2.5">
            <ZoomIn className="w-7 h-7 text-[#DC3545]" />
            Interactive Microscopy Viewer
          </h1>
          <p className="text-xs sm:text-sm text-slate-400 mt-1">
            High-precision digital smear inspection with zoom, pan, split comparison, and interactive detection overlays.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {samples.length > 0 && (
            <select
              value={activeSample?.id ?? ""}
              onChange={(e) => handleSelectSample(Number(e.target.value))}
              className="h-9 px-3 rounded-lg bg-[#111C2D] border border-slate-700 text-xs sm:text-sm text-slate-200 focus:outline-none focus:border-[#DC3545]"
              aria-label="Select analyzed sample"
            >
              {samples.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.sample_identifier} — {s.sample_name} ({s.counts?.total_cells ?? 0} cells)
                </option>
              ))}
            </select>
          )}
          <Link
            href="/analysis"
            className="crimson-glow-btn px-4 py-2 rounded-lg text-xs font-semibold text-white inline-flex items-center gap-1.5"
          >
            <Microscope className="w-3.5 h-3.5" />
            New Analysis
          </Link>
        </div>
      </div>

      {loading ? (
        <div className="clinical-surface rounded-xl h-[520px] flex items-center justify-center text-sm text-slate-400">
          Loading microscopy specimen...
        </div>
      ) : !activeSample ? (
        <div className="clinical-surface rounded-xl p-12 text-center space-y-3">
          <Microscope className="w-12 h-12 text-slate-600 mx-auto" />
          <div className="text-base font-semibold text-white">No Analyzed Specimens Available</div>
          <p className="text-xs text-slate-400 max-w-md mx-auto">
            Upload and analyze a blood smear in the Blood Cell Analysis workspace to inspect it in the microscopy viewer.
          </p>
          <Link
            href="/analysis"
            className="crimson-glow-btn inline-flex items-center gap-2 px-5 py-2.5 rounded-xl text-xs font-semibold text-white"
          >
            Go to Blood Cell Analysis <ArrowRight className="w-4 h-4" />
          </Link>
        </div>
      ) : (
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
          {/* Viewer Stage */}
          <div className="xl:col-span-9">
            <MicroscopyCanvas
              key={activeSample.id}
              originalUrl={resolveMediaUrl(activeSample.original_image_url)}
              annotatedUrl={resolveMediaUrl(activeSample.annotated_image_url)}
              detections={activeSample.detections || []}
              sampleLabel={`${activeSample.sample_identifier} · ${activeSample.sample_name}`}
              selectedDetectionIndex={selectedDetectionIdx}
              onSelectDetection={setSelectedDetectionIdx}
              heightClass="h-[520px] sm:h-[620px]"
            />
          </div>

          {/* Specimen Inspector Sidebar */}
          <div className="xl:col-span-3 space-y-4">
            <div className="clinical-surface rounded-xl p-4 space-y-3">
              <div className="flex items-center justify-between border-b border-slate-800 pb-2.5">
                <span className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                  Specimen Metadata
                </span>
                <span className="font-mono text-xs text-[#F87171] font-semibold">
                  {activeSample.sample_identifier}
                </span>
              </div>

              <div className="space-y-2 text-xs">
                <div className="flex justify-between">
                  <span className="text-slate-400">Source File</span>
                  <span className="text-slate-200 font-medium truncate max-w-[140px]">
                    {activeSample.sample_name}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-400">Timestamp</span>
                  <span className="text-slate-300 font-mono">
                    {activeSample.created_at
                      ? new Date(activeSample.created_at).toLocaleDateString()
                      : "N/A"}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-400">Avg Confidence</span>
                  <span className="text-emerald-400 font-mono">
                    {activeSample.statistics?.avg_confidence
                      ? `${(activeSample.statistics.avg_confidence * 100).toFixed(1)}%`
                      : "N/A"}
                  </span>
                </div>
              </div>

              <div className="grid grid-cols-3 gap-2 pt-2 border-t border-slate-800/80 text-center">
                <div className="p-2 rounded-lg bg-[#080F1C] border border-slate-800">
                  <div className="text-[10px] text-slate-400">RBC</div>
                  <div className="text-sm font-bold text-[#F87171] tabular-nums">
                    {activeSample.counts?.rbc_count ?? 0}
                  </div>
                </div>
                <div className="p-2 rounded-lg bg-[#080F1C] border border-slate-800">
                  <div className="text-[10px] text-slate-400">WBC</div>
                  <div className="text-sm font-bold text-indigo-400 tabular-nums">
                    {activeSample.counts?.wbc_count ?? 0}
                  </div>
                </div>
                <div className="p-2 rounded-lg bg-[#080F1C] border border-slate-800">
                  <div className="text-[10px] text-slate-400">PLT</div>
                  <div className="text-sm font-bold text-emerald-400 tabular-nums">
                    {activeSample.counts?.platelet_count ?? 0}
                  </div>
                </div>
              </div>

              <Link
                href={`/reports?id=${activeSample.id}`}
                className="w-full py-2 px-3 rounded-lg bg-[#080F1C] border border-slate-700 hover:border-[#DC3545]/40 text-xs font-medium text-slate-200 flex items-center justify-center gap-1.5 transition-colors"
              >
                <FileText className="w-3.5 h-3.5 text-[#DC3545]" />
                View Clinical Report
              </Link>
            </div>

            {/* Interactive Detections List */}
            <div className="clinical-surface rounded-xl p-4 space-y-2.5">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-white flex items-center gap-1.5">
                  <Layers className="w-3.5 h-3.5 text-[#DC3545]" />
                  Cell Detections
                </span>
                <span className="text-[11px] font-mono text-slate-400">
                  {activeSample.detections?.length ?? 0}
                </span>
              </div>

              {activeSample.detections && activeSample.detections.length > 0 ? (
                <div className="max-h-72 overflow-y-auto space-y-1.5 pr-1">
                  {activeSample.detections.slice(0, 80).map((det, idx) => (
                    <button
                      key={idx}
                      type="button"
                      onClick={() => setSelectedDetectionIdx(selectedDetectionIdx === idx ? null : idx)}
                      className={cn(
                        "w-full text-left px-2.5 py-2 rounded-lg border text-xs flex items-center justify-between transition-colors",
                        selectedDetectionIdx === idx
                          ? "bg-[#DC3545]/15 border-[#DC3545]/40 text-white"
                          : "bg-[#080F1C] border-slate-800/80 text-slate-300 hover:border-slate-700"
                      )}
                    >
                      <span className="font-medium">
                        #{idx + 1} · {det.class_name}
                      </span>
                      <span className="font-mono text-emerald-400">
                        {(det.confidence * 100).toFixed(1)}%
                      </span>
                    </button>
                  ))}
                </div>
              ) : (
                <p className="text-[11px] text-slate-500 leading-relaxed">
                  This historical record stores the annotated image without individual box coordinates. Re-analyze a
                  smear to inspect individual interactive bounding boxes.
                </p>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default function MicroscopyPage() {
  return (
    <Suspense
      fallback={
        <div className="clinical-surface rounded-xl h-96 flex items-center justify-center text-sm text-slate-400">
          Initializing Microscopy Viewer...
        </div>
      }
    >
      <MicroscopyPageContent />
    </Suspense>
  );
}

