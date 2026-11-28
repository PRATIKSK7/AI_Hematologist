"use client";

import React, { Suspense, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import {
  Clock,
  Search,
  Microscope,
  FileText,
  ZoomIn,
  Trash2,
  ArrowUpDown,
  AlertTriangle,
  Database,
} from "lucide-react";
import { hematologyApi, HistoryRecord, resolveMediaUrl } from "@/lib/api";
import { useToast } from "@/components/ToastProvider";
import { cn } from "@/lib/utils";

type SortKey = "newest" | "oldest" | "cells_desc" | "score_desc";
type ScoreFilter = "all" | "healthy" | "flagged";

function HistoryPageContent() {
  const searchParams = useSearchParams();
  const initialQuery = searchParams.get("q") || "";
  const { toast } = useToast();

  const [records, setRecords] = useState<HistoryRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState(initialQuery);
  const [scoreFilter, setScoreFilter] = useState<ScoreFilter>("all");
  const [sortBy, setSortBy] = useState<SortKey>("newest");
  const [pendingDelete, setPendingDelete] = useState<HistoryRecord | null>(null);
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    let active = true;
    hematologyApi
      .getHistory({ limit: 200 })
      .then((res) => {
        if (active) setRecords(res.items);
      })
      .catch(() => {
        if (active) {
          toast({
            title: "Failed to Load History",
            description: "Could not retrieve sample history from backend database.",
            variant: "error",
          });
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [toast]);

  const filteredAndSorted = useMemo(() => {
    const q = search.trim().toLowerCase();
    const filtered = records.filter((item) => {
      const matchesQuery =
        !q ||
        item.sample_identifier.toLowerCase().includes(q) ||
        item.sample_name.toLowerCase().includes(q) ||
        (item.gemini_report || "").toLowerCase().includes(q) ||
        (item.created_at || "").toLowerCase().includes(q);

      if (!matchesQuery) return false;

      const score = item.overall_health_score ?? 100;
      if (scoreFilter === "healthy") return score >= 75;
      if (scoreFilter === "flagged") return score < 75;
      return true;
    });

    return [...filtered].sort((a, b) => {
      if (sortBy === "oldest") {
        return new Date(a.created_at || 0).getTime() - new Date(b.created_at || 0).getTime();
      }
      if (sortBy === "cells_desc") {
        return (b.counts?.total_cells ?? 0) - (a.counts?.total_cells ?? 0);
      }
      if (sortBy === "score_desc") {
        return (b.overall_health_score ?? 0) - (a.overall_health_score ?? 0);
      }
      return new Date(b.created_at || 0).getTime() - new Date(a.created_at || 0).getTime();
    });
  }, [records, search, scoreFilter, sortBy]);

  const confirmDelete = async () => {
    if (!pendingDelete) return;
    setDeleting(true);
    try {
      await hematologyApi.deleteHistoryItem(pendingDelete.id);
      setRecords((prev) => prev.filter((r) => r.id !== pendingDelete.id));
      toast({
        title: "Sample Removed",
        description: `${pendingDelete.sample_identifier} was removed from analysis history.`,
        variant: "success",
      });
      setPendingDelete(null);
    } catch {
      toast({
        title: "Deletion Failed",
        description: "Could not delete the selected sample record.",
        variant: "error",
      });
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-white tracking-tight flex items-center gap-2.5">
            <Clock className="w-7 h-7 text-[#DC3545]" />
            Analysis History
          </h1>
          <p className="text-xs sm:text-sm text-slate-400 mt-1">
            Persistent laboratory archive of analyzed peripheral blood smears stored in SQLite.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <div className="px-3 py-1.5 rounded-lg bg-[#111C2D] border border-slate-800 text-xs text-slate-300 font-mono inline-flex items-center gap-2">
            <Database className="w-3.5 h-3.5 text-[#DC3545]" />
            {records.length} Stored Samples
          </div>
          <Link
            href="/analysis"
            className="crimson-glow-btn px-4 py-2 rounded-lg text-xs font-semibold text-white inline-flex items-center gap-1.5"
          >
            <Microscope className="w-3.5 h-3.5" />
            New Analysis
          </Link>
        </div>
      </div>

      {/* Filter & Search Bar */}
      <div className="clinical-surface rounded-xl p-4 flex flex-col lg:flex-row items-stretch lg:items-center justify-between gap-3">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by Sample ID, filename, date, or findings..."
            className="w-full h-10 pl-9 pr-4 rounded-lg bg-[#080F1C] border border-slate-800 text-xs sm:text-sm text-slate-200 placeholder:text-slate-500 focus:outline-none focus:border-[#DC3545]/60"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <div className="flex items-center gap-1 bg-[#080F1C] border border-slate-800 rounded-lg p-1 text-xs">
            {(
              [
                { id: "all", label: "All" },
                { id: "healthy", label: "Score ≥ 75" },
                { id: "flagged", label: "Flagged (< 75)" },
              ] as const
            ).map((f) => (
              <button
                key={f.id}
                type="button"
                onClick={() => setScoreFilter(f.id)}
                className={cn(
                  "px-2.5 py-1 rounded-md font-medium transition-colors",
                  scoreFilter === f.id ? "bg-[#DC3545] text-white" : "text-slate-400 hover:text-white"
                )}
              >
                {f.label}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-2 bg-[#080F1C] border border-slate-800 rounded-lg px-2.5 h-9">
            <ArrowUpDown className="w-3.5 h-3.5 text-slate-400" />
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as SortKey)}
              className="bg-transparent text-xs text-slate-200 focus:outline-none"
              aria-label="Sort history"
            >
              <option value="newest" className="bg-[#111C2D]">Newest First</option>
              <option value="oldest" className="bg-[#111C2D]">Oldest First</option>
              <option value="cells_desc" className="bg-[#111C2D]">Highest Cell Count</option>
              <option value="score_desc" className="bg-[#111C2D]">Highest Score</option>
            </select>
          </div>
        </div>
      </div>

      {/* Table / Cards */}
      <div className="clinical-surface rounded-xl overflow-hidden">
        {loading ? (
          <div className="p-8 space-y-3">
            {Array.from({ length: 5 }).map((_, i) => (
              <div key={i} className="h-14 rounded-lg bg-slate-800/60 animate-pulse" />
            ))}
          </div>
        ) : filteredAndSorted.length === 0 ? (
          <div className="py-16 px-4 text-center space-y-3">
            <Microscope className="w-10 h-10 text-slate-600 mx-auto" />
            <div className="text-sm font-semibold text-slate-200">No Matching Samples Found</div>
            <p className="text-xs text-slate-500">
              Adjust your search filters or analyze a new blood smear sample.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-[#0B1424] border-b border-slate-800 text-[11px] uppercase tracking-wider text-slate-400">
                  <th className="py-3.5 px-4 font-semibold">Sample</th>
                  <th className="py-3.5 px-4 font-semibold">Timestamp</th>
                  <th className="py-3.5 px-4 font-semibold">RBC / WBC / PLT</th>
                  <th className="py-3.5 px-4 font-semibold">Confidence</th>
                  <th className="py-3.5 px-4 font-semibold">Health Index</th>
                  <th className="py-3.5 px-4 font-semibold">Status</th>
                  <th className="py-3.5 px-4 font-semibold text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/70 text-xs sm:text-sm">
                {filteredAndSorted.map((item) => {
                  const thumb = resolveMediaUrl(item.annotated_image_url || item.original_image_url);
                  const score = item.overall_health_score;
                  const conf = item.statistics?.avg_confidence;

                  return (
                    <tr key={item.id} className="hover:bg-slate-800/30 transition-colors">
                      <td className="py-3.5 px-4">
                        <div className="flex items-center gap-3">
                          <div className="w-11 h-11 rounded-lg bg-[#080F1C] border border-slate-800 overflow-hidden shrink-0">
                            {thumb ? (
                              // eslint-disable-next-line @next/next/no-img-element
                              <img src={thumb} alt={item.sample_identifier} className="w-full h-full object-cover" />
                            ) : (
                              <div className="w-full h-full flex items-center justify-center text-slate-600">
                                <Microscope className="w-4 h-4" />
                              </div>
                            )}
                          </div>
                          <div className="min-w-0">
                            <div className="font-mono font-semibold text-white">{item.sample_identifier}</div>
                            <div className="text-xs text-slate-400 truncate max-w-[180px]">{item.sample_name}</div>
                          </div>
                        </div>
                      </td>

                      <td className="py-3.5 px-4 font-mono text-xs text-slate-300 whitespace-nowrap">
                        {item.created_at
                          ? new Date(item.created_at).toLocaleString(undefined, {
                              month: "short",
                              day: "numeric",
                              year: "numeric",
                              hour: "2-digit",
                              minute: "2-digit",
                            })
                          : "—"}
                      </td>

                      <td className="py-3.5 px-4 font-mono text-xs tabular-nums whitespace-nowrap">
                        <span className="text-[#F87171]">{item.counts?.rbc_count ?? 0}</span>
                        <span className="text-slate-600 mx-1.5">/</span>
                        <span className="text-indigo-400">{item.counts?.wbc_count ?? 0}</span>
                        <span className="text-slate-600 mx-1.5">/</span>
                        <span className="text-emerald-400">{item.counts?.platelet_count ?? 0}</span>
                        <span className="text-slate-500 ml-2">({item.counts?.total_cells ?? 0} total)</span>
                      </td>

                      <td className="py-3.5 px-4 font-mono text-xs text-slate-200">
                        {conf !== undefined ? `${(conf * 100).toFixed(1)}%` : "—"}
                      </td>

                      <td className="py-3.5 px-4">
                        {score !== null && score !== undefined ? (
                          <span
                            className={cn(
                              "px-2.5 py-0.5 rounded-full text-xs font-mono font-semibold border",
                              score >= 75
                                ? "bg-emerald-500/12 text-emerald-400 border-emerald-500/25"
                                : score >= 50
                                ? "bg-amber-500/12 text-amber-400 border-amber-500/25"
                                : "bg-[#DC3545]/12 text-[#F87171] border-[#DC3545]/30"
                            )}
                          >
                            {Math.round(score)}/100
                          </span>
                        ) : (
                          "—"
                        )}
                      </td>

                      <td className="py-3.5 px-4">
                        <span className="px-2.5 py-0.5 rounded-full text-[11px] font-medium bg-emerald-500/10 text-emerald-400 border border-emerald-500/25">
                          {item.status}
                        </span>
                      </td>

                      <td className="py-3.5 px-4 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-1.5">
                          <Link
                            href={`/reports?id=${item.id}`}
                            className="px-2.5 py-1.5 rounded-lg bg-[#080F1C] border border-slate-700/80 hover:border-[#DC3545]/50 text-xs text-slate-200 inline-flex items-center gap-1 transition-colors"
                            title="View full laboratory report"
                          >
                            <FileText className="w-3.5 h-3.5 text-[#DC3545]" />
                            <span className="hidden md:inline">Report</span>
                          </Link>
                          <Link
                            href={`/microscopy?id=${item.id}`}
                            className="p-1.5 rounded-lg bg-[#080F1C] border border-slate-700/80 hover:border-sky-400/50 text-slate-300 hover:text-white transition-colors"
                            title="Inspect in microscopy viewer"
                            aria-label={`Inspect ${item.sample_identifier} in microscopy`}
                          >
                            <ZoomIn className="w-3.5 h-3.5" />
                          </Link>
                          <button
                            type="button"
                            onClick={() => setPendingDelete(item)}
                            className="p-1.5 rounded-lg bg-[#080F1C] border border-slate-800 hover:border-[#DC3545]/50 text-slate-400 hover:text-[#F87171] transition-colors"
                            title="Delete record"
                            aria-label={`Delete ${item.sample_identifier}`}
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Delete Confirmation Modal */}
      {pendingDelete && (
        <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="clinical-surface rounded-2xl max-w-md w-full p-6 space-y-4">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-[#DC3545]/15 border border-[#DC3545]/30 flex items-center justify-center">
                <AlertTriangle className="w-5 h-5 text-[#DC3545]" />
              </div>
              <div>
                <h3 className="text-base font-semibold text-white">Delete Analysis Record?</h3>
                <p className="text-xs text-slate-400">
                  {pendingDelete.sample_identifier} ({pendingDelete.sample_name})
                </p>
              </div>
            </div>
            <p className="text-xs text-slate-300 leading-relaxed">
              This removes the analysis record from the SQLite database permanently. This action cannot be undone.
            </p>
            <div className="flex items-center justify-end gap-2.5 pt-2">
              <button
                type="button"
                disabled={deleting}
                onClick={() => setPendingDelete(null)}
                className="px-4 py-2 rounded-lg bg-[#080F1C] border border-slate-700 text-xs font-medium text-slate-300 hover:text-white"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={deleting}
                onClick={confirmDelete}
                className="crimson-glow-btn px-4 py-2 rounded-lg text-xs font-semibold text-white disabled:opacity-50"
              >
                {deleting ? "Deleting..." : "Confirm Delete"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default function HistoryPage() {
  return (
    <Suspense
      fallback={
        <div className="clinical-surface rounded-xl h-80 flex items-center justify-center text-sm text-slate-400">
          Loading analysis history...
        </div>
      }
    >
      <HistoryPageContent />
    </Suspense>
  );
}
