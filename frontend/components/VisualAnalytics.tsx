"use client";

import React from "react";
import {
  Radar,
  RadarChart,
  PolarGrid,
  PolarAngleAxis,
  PolarRadiusAxis,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  Tooltip,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
} from "recharts";
import { PieChart as PieIcon, Activity, BarChart3, Gauge } from "lucide-react";
import { DetectionItem, MorphologyData } from "@/lib/api";

interface DiseaseRisks {
  iron_deficiency_anemia: number;
  hereditary_spherocytosis: number;
  hemolytic_anemia: number;
  leukemia: number;
  infection: number;
}

interface VisualAnalyticsProps {
  risks?: DiseaseRisks | null;
  counts: {
    rbc_count: number;
    wbc_count: number;
    platelet_count: number;
  };
  confidence: number;
  classConfidences?: Record<string, number>;
  detections?: DetectionItem[];
  morphology?: MorphologyData | null;
}

const COLORS = {
  RBC: "#DC3545",
  WBC: "#3B82F6",
  Platelets: "#F59E0B",
};

interface ChartTooltipProps {
  active?: boolean;
  payload?: Array<{ name?: string; value?: number; payload?: { label?: string; count?: number; unit?: string } }>;
  label?: string;
}

function ClinicalTooltip({ active, payload, label }: ChartTooltipProps) {
  if (!active || !payload?.length) return null;
  return (
    <div className="bg-[#0B1424] border border-slate-700/80 px-3 py-2 rounded-lg shadow-xl text-xs">
      {label && <div className="text-slate-300 font-semibold mb-0.5">{label}</div>}
      {payload.map((entry, idx) => (
        <div key={idx} className="text-white font-mono tabular-nums">
          {entry.name}: {entry.value}
        </div>
      ))}
    </div>
  );
}

export function VisualAnalytics({
  risks,
  counts,
  confidence,
  classConfidences,
  detections = [],
  morphology,
}: VisualAnalyticsProps) {
  const pieData = [
    { name: "RBC", value: counts.rbc_count, color: COLORS.RBC },
    { name: "WBC", value: counts.wbc_count, color: COLORS.WBC },
    { name: "Platelets", value: counts.platelet_count, color: COLORS.Platelets },
  ].filter((d) => d.value > 0);

  const countBarData = [
    { name: "RBC", count: counts.rbc_count, fill: COLORS.RBC },
    { name: "WBC", count: counts.wbc_count, fill: COLORS.WBC },
    { name: "Platelets", count: counts.platelet_count, fill: COLORS.Platelets },
  ];

  // Build real confidence distribution from detections[] if present, otherwise per-class average confidences
  const confidenceDistributionData = React.useMemo(() => {
    if (detections.length > 0) {
      const bins = [
        { bucket: "0-25%", count: 0 },
        { bucket: "25-50%", count: 0 },
        { bucket: "50-75%", count: 0 },
        { bucket: "75-100%", count: 0 },
      ];
      for (const d of detections) {
        const pct = (d.confidence || 0) * 100;
        if (pct < 25) bins[0].count += 1;
        else if (pct < 50) bins[1].count += 1;
        else if (pct < 75) bins[2].count += 1;
        else bins[3].count += 1;
      }
      return { mode: "histogram" as const, data: bins };
    }

    const fallbackBars = Object.entries(classConfidences || {}).map(([cls, conf]) => ({
      bucket: cls,
      count: Number((conf * 100).toFixed(1)),
    }));
    return { mode: "class_avg" as const, data: fallbackBars };
  }, [detections, classConfidences]);

  const radarData = risks
    ? [
        { subject: "Iron Def.", A: risks.iron_deficiency_anemia || 0, fullMark: 100 },
        { subject: "Spherocytosis", A: risks.hereditary_spherocytosis || 0, fullMark: 100 },
        { subject: "Hemolytic", A: risks.hemolytic_anemia || 0, fullMark: 100 },
        { subject: "Leukemia", A: risks.leukemia || 0, fullMark: 100 },
        { subject: "Infection", A: risks.infection || 0, fullMark: 100 },
      ]
    : [];

  const morphData =
    morphology && morphology.total_analyzed > 0
      ? Object.keys(morphology.percentages)
          .map((key) => ({
            name: key,
            percentage: morphology.percentages[key],
            count: morphology.counts[key],
          }))
          .filter((item) => item.count > 0 || item.percentage > 0)
          .sort((a, b) => b.percentage - a.percentage)
      : [];

  return (
    <div className="w-full space-y-4">
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {/* Blood Cell Distribution Donut */}
        <div className="clinical-surface rounded-xl p-4 sm:p-5">
          <h3 className="text-sm font-semibold text-white mb-3 flex items-center gap-2">
            <PieIcon className="w-4 h-4 text-[#DC3545]" />
            Blood Cell Distribution
          </h3>
          <div className="h-56 w-full relative">
            {pieData.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={pieData}
                    cx="50%"
                    cy="50%"
                    innerRadius={54}
                    outerRadius={76}
                    paddingAngle={4}
                    dataKey="value"
                    stroke="none"
                  >
                    {pieData.map((entry) => (
                      <Cell key={entry.name} fill={entry.color} />
                    ))}
                  </Pie>
                  <Tooltip content={<ClinicalTooltip />} />
                </PieChart>
              </ResponsiveContainer>
            ) : (
              <div className="w-full h-full flex items-center justify-center text-xs text-slate-500">
                No cells detected in sample
              </div>
            )}
            <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
              <div className="text-xl font-bold text-white font-mono tabular-nums">
                {(confidence * 100).toFixed(1)}%
              </div>
              <div className="text-[10px] text-slate-400 uppercase tracking-wider">Avg Conf</div>
            </div>
          </div>
          <div className="flex items-center justify-center gap-4 text-xs text-slate-300 mt-1">
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-full bg-[#DC3545]" /> RBC ({counts.rbc_count})
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-full bg-[#3B82F6]" /> WBC ({counts.wbc_count})
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-full bg-[#F59E0B]" /> PLT ({counts.platelet_count})
            </span>
          </div>
        </div>

        {/* Class-wise Detection Counts */}
        <div className="clinical-surface rounded-xl p-4 sm:p-5">
          <h3 className="text-sm font-semibold text-white mb-3 flex items-center gap-2">
            <BarChart3 className="w-4 h-4 text-indigo-400" />
            Class-Wise Detection Counts
          </h3>
          <div className="h-60 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={countBarData} margin={{ top: 10, right: 16, left: -12, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.12)" vertical={false} />
                <XAxis dataKey="name" tick={{ fill: "#CBD5E1", fontSize: 11 }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fill: "#64748B", fontSize: 11 }} axisLine={false} tickLine={false} allowDecimals={false} />
                <Tooltip content={<ClinicalTooltip />} cursor={{ fill: "rgba(148,163,184,0.06)" }} />
                <Bar dataKey="count" name="Detected Cells" radius={[6, 6, 0, 0]} barSize={36}>
                  {countBarData.map((entry) => (
                    <Cell key={entry.name} fill={entry.fill} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Confidence Distribution */}
        <div className="clinical-surface rounded-xl p-4 sm:p-5">
          <h3 className="text-sm font-semibold text-white mb-3 flex items-center gap-2">
            <Gauge className="w-4 h-4 text-emerald-400" />
            {confidenceDistributionData.mode === "histogram"
              ? "Detection Confidence Distribution"
              : "Class Confidence Profile (%)"}
          </h3>
          <div className="h-56 w-full">
            {confidenceDistributionData.data.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={confidenceDistributionData.data}
                  margin={{ top: 10, right: 16, left: -12, bottom: 0 }}
                >
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.12)" vertical={false} />
                  <XAxis dataKey="bucket" tick={{ fill: "#CBD5E1", fontSize: 11 }} axisLine={false} tickLine={false} />
                  <YAxis
                    tick={{ fill: "#64748B", fontSize: 11 }}
                    axisLine={false}
                    tickLine={false}
                    unit={confidenceDistributionData.mode === "class_avg" ? "%" : ""}
                  />
                  <Tooltip content={<ClinicalTooltip />} cursor={{ fill: "rgba(148,163,184,0.06)" }} />
                  <Bar
                    dataKey="count"
                    name={confidenceDistributionData.mode === "histogram" ? "Detections" : "Confidence %"}
                    fill="#10B981"
                    radius={[6, 6, 0, 0]}
                    barSize={32}
                  />
                </BarChart>
              </ResponsiveContainer>
            ) : (
              <div className="h-full flex items-center justify-center text-xs text-slate-500">
                Confidence telemetry unavailable
              </div>
            )}
          </div>
        </div>

        {/* Risk Radar */}
        {radarData.length > 0 && (
          <div className="clinical-surface rounded-xl p-4 sm:p-5">
            <h3 className="text-sm font-semibold text-white mb-3 flex items-center gap-2">
              <Activity className="w-4 h-4 text-[#DC3545]" />
              Heuristic Risk Vector Map
            </h3>
            <div className="h-56 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <RadarChart cx="50%" cy="50%" outerRadius="68%" data={radarData}>
                  <PolarGrid stroke="rgba(148,163,184,0.18)" />
                  <PolarAngleAxis dataKey="subject" tick={{ fill: "#CBD5E1", fontSize: 11 }} />
                  <PolarRadiusAxis angle={30} domain={[0, 100]} tick={{ fill: "#64748B", fontSize: 10 }} />
                  <Radar
                    name="Risk Index"
                    dataKey="A"
                    stroke="#DC3545"
                    fill="#DC3545"
                    fillOpacity={0.32}
                  />
                  <Tooltip content={<ClinicalTooltip />} />
                </RadarChart>
              </ResponsiveContainer>
            </div>
          </div>
        )}
      </div>

      {/* RBC Morphology Breakdown */}
      {morphData.length > 0 && (
        <div className="clinical-surface rounded-xl p-4 sm:p-5">
          <div className="flex items-center justify-between mb-3">
            <h3 className="text-sm font-semibold text-white flex items-center gap-2">
              <BarChart3 className="w-4 h-4 text-[#DC3545]" />
              RBC Morphology Classification ({morphology?.total_analyzed} Erythrocytes)
            </h3>
            <span className="text-[11px] font-mono text-slate-400">EfficientNetB0 · Chula RBC-12</span>
          </div>
          <div className="h-60 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={morphData} margin={{ top: 10, right: 16, left: -10, bottom: 24 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.12)" vertical={false} />
                <XAxis
                  dataKey="name"
                  tick={{ fill: "#CBD5E1", fontSize: 11 }}
                  angle={-30}
                  textAnchor="end"
                  height={56}
                  axisLine={false}
                  tickLine={false}
                />
                <YAxis tick={{ fill: "#64748B", fontSize: 11 }} axisLine={false} tickLine={false} unit="%" />
                <Tooltip content={<ClinicalTooltip />} cursor={{ fill: "rgba(148,163,184,0.06)" }} />
                <Bar dataKey="percentage" name="Presence (%)" fill="#DC3545" radius={[6, 6, 0, 0]} barSize={28} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      )}
    </div>
  );
}
