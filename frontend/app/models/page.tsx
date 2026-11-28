"use client";

import React, { useCallback, useEffect, useState } from "react";
import {
  Cpu,
  Server,
  Database,
  Sparkles,
  CheckCircle2,
  XCircle,
  RefreshCw,
  Layers,
  Microscope,
} from "lucide-react";
import {
  hematologyApi,
  HealthStatus,
  DebugStatus,
  ModelInfo,
  DashboardStats,
} from "@/lib/api";

const DEFAULT_MORPHOLOGY_CLASSES = [
  "BurrCell",
  "Elliptocyte",
  "Hypochromia",
  "Macrocyte",
  "Microcyte",
  "Normal",
  "Ovalocyte",
  "Schistocyte",
  "Spherocyte",
  "Stomatocyte",
  "TargetCell",
];

export default function ModelInformationPage() {
  const [health, setHealth] = useState<HealthStatus | null>(null);
  const [debug, setDebug] = useState<DebugStatus | null>(null);
  const [modelInfo, setModelInfo] = useState<ModelInfo | null>(null);
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [refreshing, setRefreshing] = useState(false);
  const [lastSync, setLastSync] = useState("");

  const fetchModelsSnapshot = useCallback(async () => {
    const [h, d, m, s] = await Promise.allSettled([
      hematologyApi.getHealth(),
      hematologyApi.getDebugStatus(),
      hematologyApi.getModelInfo(),
      hematologyApi.getDashboardStats(),
    ]);

    if (h.status === "fulfilled") setHealth(h.value);
    else setHealth({ fastapi: false, database: false, gemini: false, model: false, status: "offline" });

    if (d.status === "fulfilled") setDebug(d.value);
    if (m.status === "fulfilled") setModelInfo(m.value);
    if (s.status === "fulfilled") setStats(s.value);
    setLastSync(new Date().toLocaleTimeString());
  }, []);

  const loadAll = useCallback(async () => {
    setRefreshing(true);
    try {
      await fetchModelsSnapshot();
    } finally {
      setRefreshing(false);
    }
  }, [fetchModelsSnapshot]);

  useEffect(() => {
    let active = true;
    Promise.allSettled([
      hematologyApi.getHealth(),
      hematologyApi.getDebugStatus(),
      hematologyApi.getModelInfo(),
      hematologyApi.getDashboardStats(),
    ]).then(([h, d, m, s]) => {
      if (!active) return;
      if (h.status === "fulfilled") setHealth(h.value);
      else setHealth({ fastapi: false, database: false, gemini: false, model: false, status: "offline" });
      if (d.status === "fulfilled") setDebug(d.value);
      if (m.status === "fulfilled") setModelInfo(m.value);
      if (s.status === "fulfilled") setStats(s.value);
      setLastSync(new Date().toLocaleTimeString());
    });
    return () => {
      active = false;
    };
  }, []);

  const detectionClasses = modelInfo?.class_names || debug?.class_names || ["RBC", "WBC", "Platelets"];
  const morphologyClasses = debug?.morphology_classes || DEFAULT_MORPHOLOGY_CLASSES;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-white tracking-tight flex items-center gap-2.5">
            <Cpu className="w-7 h-7 text-[#DC3545]" />
            Model Information &amp; System Diagnostics
          </h1>
          <p className="text-xs sm:text-sm text-slate-400 mt-1">
            Live architecture telemetry, supported hematology classes, and backend pipeline health.
          </p>
        </div>

        <button
          type="button"
          onClick={loadAll}
          disabled={refreshing}
          className="px-4 py-2 rounded-lg bg-[#111C2D] border border-slate-700 hover:border-[#DC3545]/50 text-xs font-semibold text-slate-200 inline-flex items-center gap-2 disabled:opacity-50 transition-colors self-start"
        >
          <RefreshCw className={`w-3.5 h-3.5 text-[#DC3545] ${refreshing ? "animate-spin" : ""}`} />
          {refreshing ? "Refreshing..." : "Refresh Status"}
        </button>
      </div>

      {/* Live Service Status Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <ServiceStatusCard
          title="FastAPI Gateway"
          detail="REST inference & static uploads"
          online={health?.fastapi}
          icon={<Server className="w-5 h-5" />}
        />
        <ServiceStatusCard
          title="YOLOv8 Engine"
          detail="Spatial blood cell localization"
          online={debug?.yolo_loaded ?? health?.model}
          icon={<Microscope className="w-5 h-5" />}
        />
        <ServiceStatusCard
          title="EfficientNetB0"
          detail="11-class RBC morphology classifier"
          online={debug?.tf_loaded ?? health?.model}
          icon={<Layers className="w-5 h-5" />}
        />
        <ServiceStatusCard
          title="SQLite & Gemini"
          detail={health?.gemini ? "DB + Gemini Copilot active" : "DB active · Local fallback report"}
          online={health?.database}
          icon={<Database className="w-5 h-5" />}
        />
      </div>

      {/* Model Specifications */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="clinical-surface rounded-xl p-5 sm:p-6 space-y-4">
          <div className="flex items-center justify-between border-b border-slate-800 pb-3">
            <h2 className="text-base font-semibold text-white">Primary Detection Model (YOLOv8)</h2>
            <span className="px-2.5 py-0.5 rounded-full text-[11px] font-mono bg-[#DC3545]/15 text-[#F87171] border border-[#DC3545]/30">
              {modelInfo?.model_version || debug?.model_version || "YOLOv8"}
            </span>
          </div>

          <div className="space-y-3 text-xs">
            <div>
              <div className="text-slate-400 uppercase tracking-wider text-[11px] font-semibold">Weights Path</div>
              <div className="mt-1 p-2.5 rounded-lg bg-[#080F1C] border border-slate-800 font-mono text-slate-200 break-all">
                {modelInfo?.model_path || debug?.model_path || "backend/models/weights/best.pt"}
              </div>
            </div>

            <div>
              <div className="text-slate-400 uppercase tracking-wider text-[11px] font-semibold">
                Supported Cell Classes ({detectionClasses.length})
              </div>
              <div className="flex flex-wrap gap-2 mt-2">
                {detectionClasses.map((name, idx) => (
                  <span
                    key={name}
                    className="px-3 py-1 rounded-full bg-[#080F1C] border border-slate-700 text-xs font-medium text-slate-200 font-mono"
                  >
                    {idx}: {name}
                  </span>
                ))}
              </div>
            </div>

            <div className="pt-2 border-t border-slate-800/80 grid grid-cols-2 gap-3">
              <div className="p-3 rounded-lg bg-[#080F1C] border border-slate-800">
                <div className="text-[11px] text-slate-400">Inference Resolution</div>
                <div className="text-sm font-mono font-semibold text-white mt-0.5">1024 × 1024 px</div>
              </div>
              <div className="p-3 rounded-lg bg-[#080F1C] border border-slate-800">
                <div className="text-[11px] text-slate-400">Post-Processing</div>
                <div className="text-sm font-mono font-semibold text-white mt-0.5">Centroid NMS + Area</div>
              </div>
            </div>
          </div>
        </div>

        <div className="clinical-surface rounded-xl p-5 sm:p-6 space-y-4">
          <div className="flex items-center justify-between border-b border-slate-800 pb-3">
            <h2 className="text-base font-semibold text-white">Erythrocyte Morphology Classifier</h2>
            <span className="px-2.5 py-0.5 rounded-full text-[11px] font-mono bg-indigo-500/15 text-indigo-300 border border-indigo-400/30">
              EfficientNetB0 · Keras
            </span>
          </div>

          <div className="space-y-3 text-xs">
            <p className="text-slate-300 leading-relaxed">
              Every detected RBC bounding box is cropped with 5% anatomical padding, resized to 224×224 RGB, and
              classified across 11 Chula RBC-12 morphological phenotypes.
            </p>

            <div>
              <div className="text-slate-400 uppercase tracking-wider text-[11px] font-semibold">
                Supported Morphology Classes ({morphologyClasses.length})
              </div>
              <div className="flex flex-wrap gap-1.5 mt-2">
                {morphologyClasses.map((cls) => (
                  <span
                    key={cls}
                    className="px-2.5 py-1 rounded-md bg-[#080F1C] border border-slate-800 text-[11px] font-mono text-slate-300"
                  >
                    {cls}
                  </span>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Real Database Telemetry */}
      <div className="clinical-surface rounded-xl p-5 sm:p-6 space-y-4">
        <div className="flex items-center justify-between border-b border-slate-800 pb-3">
          <h2 className="text-base font-semibold text-white flex items-center gap-2">
            <Sparkles className="w-4 h-4 text-[#DC3545]" />
            Observed Pipeline Telemetry (From SQLite History)
          </h2>
          {lastSync && <span className="text-[11px] font-mono text-slate-400">Synced {lastSync}</span>}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 text-xs">
          <TelemetryStat
            label="Processed Samples"
            value={stats ? String(stats.total_samples) : "—"}
          />
          <TelemetryStat
            label="Mean Overall Confidence"
            value={
              stats?.avg_confidence !== null && stats?.avg_confidence !== undefined
                ? `${(stats.avg_confidence * 100).toFixed(1)}%`
                : "—"
            }
          />
          <TelemetryStat
            label="Mean RBC / WBC Conf"
            value={
              stats
                ? `${
                    stats.avg_rbc_confidence !== null ? `${(stats.avg_rbc_confidence * 100).toFixed(1)}%` : "—"
                  } / ${
                    stats.avg_wbc_confidence !== null ? `${(stats.avg_wbc_confidence * 100).toFixed(1)}%` : "—"
                  }`
                : "—"
            }
          />
          <TelemetryStat
            label="Recorded Avg Inference Time"
            value={
              stats?.avg_inference_time_ms !== null && stats?.avg_inference_time_ms !== undefined
                ? `${stats.avg_inference_time_ms} ms`
                : "Recorded on new runs"
            }
          />
        </div>
      </div>
    </div>
  );
}

function ServiceStatusCard({
  title,
  detail,
  online,
  icon,
}: {
  title: string;
  detail: string;
  online?: boolean;
  icon: React.ReactNode;
}) {
  const isLoading = online === undefined;
  return (
    <div className="clinical-surface rounded-xl p-4 space-y-3">
      <div className="flex items-center justify-between">
        <div className="p-2.5 rounded-lg bg-[#080F1C] border border-slate-800 text-slate-200">{icon}</div>
        {isLoading ? (
          <span className="text-xs text-slate-400 font-mono">Checking...</span>
        ) : online ? (
          <CheckCircle2 className="w-5 h-5 text-emerald-400" />
        ) : (
          <XCircle className="w-5 h-5 text-[#DC3545]" />
        )}
      </div>
      <div>
        <div className="text-sm font-semibold text-white">{title}</div>
        <div className="text-xs text-slate-400 mt-0.5">{detail}</div>
      </div>
      <div className="text-[11px] font-mono">
        {isLoading ? (
          <span className="text-slate-500">Probing endpoint...</span>
        ) : online ? (
          <span className="text-emerald-400">ONLINE</span>
        ) : (
          <span className="text-[#F87171]">OFFLINE</span>
        )}
      </div>
    </div>
  );
}

function TelemetryStat({ label, value }: { label: string; value: string }) {
  return (
    <div className="p-3.5 rounded-lg bg-[#080F1C] border border-slate-800">
      <div className="text-slate-400 text-[11px]">{label}</div>
      <div className="text-base font-bold text-white font-mono mt-1 tabular-nums">{value}</div>
    </div>
  );
}
