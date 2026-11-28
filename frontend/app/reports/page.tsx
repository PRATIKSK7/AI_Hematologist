"use client";

import React, { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import {
  FileText,
  Printer,
  Download,
  Microscope,
  ShieldAlert,
  ZoomIn,
  Cpu,
  ArrowRight,
} from "lucide-react";
import { hematologyApi, HistoryRecord, resolveMediaUrl } from "@/lib/api";
import { BrandMark } from "@/components/BrandMark";
import { useToast } from "@/components/ToastProvider";

function ReportsPageContent() {
  const searchParams = useSearchParams();
  const requestedId = searchParams.get("id");
  const { toast } = useToast();

  const [records, setRecords] = useState<HistoryRecord[]>([]);
  const [selected, setSelected] = useState<HistoryRecord | null>(null);
  const [loading, setLoading] = useState(true);
  const [exportingPdf, setExportingPdf] = useState(false);

  useEffect(() => {
    let active = true;
    const load = async () => {
      try {
        const res = await hematologyApi.getHistory({ limit: 100 });
        if (!active) return;
        setRecords(res.items);

        const targetId = requestedId ? Number(requestedId) : null;
        const matched = targetId ? res.items.find((r) => r.id === targetId) : undefined;
        setSelected(matched || res.items[0] || null);
      } catch {
        toast({
          title: "Could Not Load Reports",
          description: "Failed to retrieve persisted analysis reports.",
          variant: "error",
        });
      } finally {
        if (active) setLoading(false);
      }
    };
    load();
    return () => {
      active = false;
    };
  }, [requestedId, toast]);

  const handleBackendPdf = async () => {
    if (!selected || !selected.annotated_image_url) return;
    setExportingPdf(true);
    try {
      const res = await hematologyApi.generatePdf({
        counts: selected.counts as Record<string, unknown>,
        statistics: selected.statistics as Record<string, unknown>,
        morphology: (selected.morphology as unknown as Record<string, unknown>) || null,
        gemini_report: selected.gemini_report || "",
        annotated_image_url: selected.annotated_image_url,
        disease_risks: (selected.disease_risks as Record<string, number>) || null,
        overall_health_score:
          selected.overall_health_score !== null ? Math.round(selected.overall_health_score) : null,
      });
      const url = resolveMediaUrl(res.pdf_url);
      if (url) {
        window.open(url, "_blank", "noopener,noreferrer");
        toast({ title: "PDF Generated", description: "Download opened in a new tab.", variant: "success" });
      }
    } catch {
      toast({
        title: "PDF Export Failed",
        description: "Unable to generate backend PDF for this sample.",
        variant: "error",
      });
    } finally {
      setExportingPdf(false);
    }
  };

  const handlePrint = () => {
    window.print();
  };

  const morphologyRows = selected?.morphology?.counts
    ? Object.entries(selected.morphology.counts)
        .filter(([, count]) => count > 0)
        .sort((a, b) => b[1] - a[1])
    : [];

  return (
    <div className="space-y-6">
      {/* Page Controls (Hidden on Print) */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 no-print">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-white tracking-tight flex items-center gap-2.5">
            <FileText className="w-7 h-7 text-[#DC3545]" />
            Laboratory Reports
          </h1>
          <p className="text-xs sm:text-sm text-slate-400 mt-1">
            Structured hematology AI reports generated from persisted sample detections and morphology counts.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {records.length > 0 && (
            <select
              value={selected?.id ?? ""}
              onChange={(e) => {
                const found = records.find((r) => r.id === Number(e.target.value)) || null;
                setSelected(found);
              }}
              className="h-9 px-3 rounded-lg bg-[#111C2D] border border-slate-700 text-xs sm:text-sm text-slate-200 focus:outline-none focus:border-[#DC3545]"
              aria-label="Select report sample"
            >
              {records.map((r) => (
                <option key={r.id} value={r.id}>
                  {r.sample_identifier} — {r.sample_name}
                </option>
              ))}
            </select>
          )}

          {selected && (
            <>
              <Link
                href={`/microscopy?id=${selected.id}`}
                className="px-3.5 py-2 rounded-lg bg-[#111C2D] border border-slate-700 hover:border-slate-500 text-xs font-medium text-slate-200 inline-flex items-center gap-1.5"
              >
                <ZoomIn className="w-3.5 h-3.5 text-[#DC3545]" />
                Microscopy
              </Link>
              <button
                type="button"
                onClick={handlePrint}
                className="px-3.5 py-2 rounded-lg bg-[#111C2D] border border-slate-700 hover:border-slate-500 text-xs font-medium text-slate-200 inline-flex items-center gap-1.5"
              >
                <Printer className="w-3.5 h-3.5" />
                Print / Save PDF
              </button>
              <button
                type="button"
                onClick={handleBackendPdf}
                disabled={exportingPdf}
                className="crimson-glow-btn px-4 py-2 rounded-lg text-xs font-semibold text-white inline-flex items-center gap-1.5 disabled:opacity-50"
              >
                <Download className="w-3.5 h-3.5" />
                {exportingPdf ? "Generating..." : "Export PDF"}
              </button>
            </>
          )}
        </div>
      </div>

      {loading ? (
        <div className="clinical-surface rounded-xl h-96 flex items-center justify-center text-sm text-slate-400">
          Loading laboratory report...
        </div>
      ) : !selected ? (
        <div className="clinical-surface rounded-xl p-12 text-center space-y-3">
          <FileText className="w-12 h-12 text-slate-600 mx-auto" />
          <div className="text-base font-semibold text-white">No Reports Available</div>
          <p className="text-xs text-slate-400">Analyze a blood smear image to generate your first report.</p>
          <Link
            href="/analysis"
            className="crimson-glow-btn inline-flex items-center gap-2 px-5 py-2.5 rounded-xl text-xs font-semibold text-white"
          >
            Start New Analysis <ArrowRight className="w-4 h-4" />
          </Link>
        </div>
      ) : (
        /* Printable Laboratory Report Sheet */
        <article className="clinical-surface print-sheet rounded-2xl p-6 sm:p-8 lg:p-10 space-y-8 max-w-5xl mx-auto">
          {/* Report Header */}
          <header className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b border-slate-800 print:border-slate-300">
            <div className="flex items-center gap-3.5">
              <BrandMark className="w-11 h-11 shrink-0" />
              <div>
                <div className="text-lg sm:text-xl font-bold tracking-tight">AI Hematologist</div>
                <div className="text-xs text-slate-400 print-muted">
                  Automated Blood Smear Microscopy &amp; Morphology Report
                </div>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-x-6 gap-y-1 text-xs">
              <span className="text-slate-400 print-muted">Sample ID:</span>
              <span className="font-mono font-semibold text-[#F87171] print:text-slate-900">
                {selected.sample_identifier}
              </span>
              <span className="text-slate-400 print-muted">Source Specimen:</span>
              <span className="font-mono truncate max-w-[180px]">{selected.sample_name}</span>
              <span className="text-slate-400 print-muted">Analysis Date:</span>
              <span className="font-mono">
                {selected.created_at ? new Date(selected.created_at).toLocaleString() : "N/A"}
              </span>
            </div>
          </header>

          {/* Specimen Plates: Original & Annotated */}
          <section className="space-y-3">
            <h2 className="text-sm font-semibold uppercase tracking-wider text-slate-300 print:text-slate-800">
              1. Microscopy Specimen Plates
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="print-card rounded-xl bg-[#0B1424] border border-slate-800 p-3 space-y-2">
                <div className="text-xs font-medium text-slate-400 print-muted">Original Smear Image</div>
                <div className="h-60 bg-[#050A14] rounded-lg overflow-hidden flex items-center justify-center">
                  {selected.original_image_url ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={resolveMediaUrl(selected.original_image_url) || ""}
                      alt="Original blood smear"
                      className="max-w-full max-h-full object-contain"
                    />
                  ) : (
                    <span className="text-xs text-slate-500">Original file not archived for this legacy run</span>
                  )}
                </div>
              </div>

              <div className="print-card rounded-xl bg-[#0B1424] border border-slate-800 p-3 space-y-2">
                <div className="text-xs font-medium text-slate-400 print-muted">AI-Annotated Detection Plate</div>
                <div className="h-60 bg-[#050A14] rounded-lg overflow-hidden flex items-center justify-center">
                  {selected.annotated_image_url ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={resolveMediaUrl(selected.annotated_image_url) || ""}
                      alt="AI annotated blood smear"
                      className="max-w-full max-h-full object-contain"
                    />
                  ) : (
                    <span className="text-xs text-slate-500">Annotated plate unavailable</span>
                  )}
                </div>
              </div>
            </div>
          </section>

          {/* Detection Summary Table */}
          <section className="space-y-3">
            <h2 className="text-sm font-semibold uppercase tracking-wider text-slate-300 print:text-slate-800">
              2. Class-Wise Cell Detection Summary
            </h2>
            <div className="print-card rounded-xl bg-[#0B1424] border border-slate-800 overflow-hidden">
              <table className="w-full text-left text-xs sm:text-sm">
                <thead className="bg-[#080F1C] print:bg-slate-100 border-b border-slate-800 print:border-slate-300 text-slate-400 print:text-slate-700">
                  <tr>
                    <th className="py-2.5 px-4 font-semibold">Cell Category</th>
                    <th className="py-2.5 px-4 font-semibold">Detected Count</th>
                    <th className="py-2.5 px-4 font-semibold">Sample Share (%)</th>
                    <th className="py-2.5 px-4 font-semibold">Mean Class Confidence</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/70 print:divide-slate-200 font-mono">
                  <tr>
                    <td className="py-2.5 px-4 font-sans font-medium">Red Blood Cells (RBC)</td>
                    <td className="py-2.5 px-4">{selected.counts?.rbc_count ?? 0}</td>
                    <td className="py-2.5 px-4">{selected.counts?.rbc_percentage ?? 0}%</td>
                    <td className="py-2.5 px-4">
                      {selected.statistics?.class_confidences?.RBC !== undefined
                        ? `${(selected.statistics.class_confidences.RBC * 100).toFixed(1)}%`
                        : "—"}
                    </td>
                  </tr>
                  <tr>
                    <td className="py-2.5 px-4 font-sans font-medium">White Blood Cells (WBC)</td>
                    <td className="py-2.5 px-4">{selected.counts?.wbc_count ?? 0}</td>
                    <td className="py-2.5 px-4">{selected.counts?.wbc_percentage ?? 0}%</td>
                    <td className="py-2.5 px-4">
                      {selected.statistics?.class_confidences?.WBC !== undefined
                        ? `${(selected.statistics.class_confidences.WBC * 100).toFixed(1)}%`
                        : "—"}
                    </td>
                  </tr>
                  <tr>
                    <td className="py-2.5 px-4 font-sans font-medium">Platelets (PLT)</td>
                    <td className="py-2.5 px-4">{selected.counts?.platelet_count ?? 0}</td>
                    <td className="py-2.5 px-4">{selected.counts?.platelet_percentage ?? 0}%</td>
                    <td className="py-2.5 px-4">
                      {selected.statistics?.class_confidences?.Platelets !== undefined
                        ? `${(selected.statistics.class_confidences.Platelets * 100).toFixed(1)}%`
                        : "—"}
                    </td>
                  </tr>
                  <tr className="bg-[#080F1C]/60 print:bg-slate-50 font-semibold">
                    <td className="py-2.5 px-4 font-sans">Total Detected Cells</td>
                    <td className="py-2.5 px-4">{selected.counts?.total_cells ?? 0}</td>
                    <td className="py-2.5 px-4">100%</td>
                    <td className="py-2.5 px-4">
                      {selected.statistics?.avg_confidence !== undefined
                        ? `${(selected.statistics.avg_confidence * 100).toFixed(1)}% overall`
                        : "—"}
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>
          </section>

          {/* RBC Morphology Table */}
          {morphologyRows.length > 0 && (
            <section className="space-y-3">
              <h2 className="text-sm font-semibold uppercase tracking-wider text-slate-300 print:text-slate-800">
                3. Erythrocyte Morphology Classification ({selected.morphology?.total_analyzed} Analyzed)
              </h2>
              <div className="print-card rounded-xl bg-[#0B1424] border border-slate-800 overflow-hidden">
                <table className="w-full text-left text-xs sm:text-sm">
                  <thead className="bg-[#080F1C] print:bg-slate-100 border-b border-slate-800 print:border-slate-300 text-slate-400 print:text-slate-700">
                    <tr>
                      <th className="py-2.5 px-4 font-semibold">Morphology Subtype</th>
                      <th className="py-2.5 px-4 font-semibold">Count</th>
                      <th className="py-2.5 px-4 font-semibold">Share (%)</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-800/70 print:divide-slate-200 font-mono">
                    {morphologyRows.map(([cls, count]) => (
                      <tr key={cls}>
                        <td className="py-2 px-4 font-sans font-medium">{cls}</td>
                        <td className="py-2 px-4">{count}</td>
                        <td className="py-2 px-4">{selected.morphology?.percentages?.[cls] ?? 0}%</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>
          )}

          {/* AI Clinical Narrative */}
          <section className="space-y-3">
            <h2 className="text-sm font-semibold uppercase tracking-wider text-slate-300 print:text-slate-800">
              {morphologyRows.length > 0 ? "4." : "3."} AI Hematology Narrative &amp; Insights
            </h2>
            <div className="print-card rounded-xl bg-[#0B1424] border border-slate-800 p-5 text-xs sm:text-sm text-slate-300 print:text-slate-800 leading-relaxed whitespace-pre-wrap">
              {selected.gemini_report || "No narrative recorded."}
            </div>
          </section>

          {/* Model Info & Medical Disclaimer */}
          <footer className="pt-4 border-t border-slate-800 print:border-slate-300 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-400 print-muted">
              <span className="inline-flex items-center gap-1.5">
                <Cpu className="w-3.5 h-3.5 text-[#DC3545]" />
                Models: YOLOv8 (RBC, WBC, Platelets) · EfficientNetB0 (Chula RBC-12) · Gemini Clinical Copilot
              </span>
              <span className="inline-flex items-center gap-1.5 font-mono">
                <Microscope className="w-3.5 h-3.5" />
                {selected.inference_time_ms ? `Inference: ${selected.inference_time_ms} ms` : "Persisted Record"}
              </span>
            </div>

            <div className="print-card rounded-xl border border-amber-500/30 bg-[#0B1424] p-3.5 flex items-start gap-2.5 text-xs text-slate-300 print:text-slate-700">
              <ShieldAlert className="w-4 h-4 text-amber-500 shrink-0 mt-0.5" />
              <div>
                <strong>Medical Disclaimer:</strong> This report is generated from image-based machine learning outputs
                for research, educational, and demonstration purposes only. Image-based cell counts are not equivalent
                to a laboratory complete blood count (CBC) and do not constitute a medical diagnosis. Always consult a
                qualified hematologist or healthcare professional for clinical interpretation.
              </div>
            </div>
          </footer>
        </article>
      )}
    </div>
  );
}

export default function ReportsPage() {
  return (
    <Suspense
      fallback={
        <div className="clinical-surface rounded-xl h-80 flex items-center justify-center text-sm text-slate-400">
          Loading clinical report...
        </div>
      }
    >
      <ReportsPageContent />
    </Suspense>
  );
}
